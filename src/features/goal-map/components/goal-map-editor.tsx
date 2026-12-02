import { useQueryClient } from "@tanstack/react-query";
import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { useMachine } from "@xstate/react";
import type { Connection, NodeMouseHandler } from "@xyflow/react";
import { applyEdgeChanges, applyNodeChanges, ReactFlowProvider, useReactFlow } from "@xyflow/react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { Suspense, useCallback, useEffect, useMemo, useState, lazy } from "react";

import "@xyflow/react/dist/style.css";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { AddConceptDialog } from "@/features/goal-map/components/add-concept-dialog";
import { AddLinkDialog } from "@/features/goal-map/components/add-link-dialog";
import { EditorToolbar } from "@/features/goal-map/components/editor-toolbar";
import { PenFrameOverlay } from "@/features/goal-map/components/pen-frame-overlay";
import { SaveDialog, WarningsPanel } from "@/features/goal-map/components/save-dialog";
import { SegmentManagerDialog } from "@/features/goal-map/components/segment-manager-dialog";
import { useSaveDialog } from "@/features/goal-map/hooks/use-save-dialog";
import {
	activeSegmentConfigIdAtom,
	conceptDialogOpenAtom,
	contextMenuAtom,
	editNodeAtom,
	imagesAtom,
	linkDialogOpenAtom,
	materialDialogOpenAtom,
	materialTextAtom,
	searchOpenAtom,
} from "@/features/goal-map/lib/atoms";
import { assignHeaderOffsets } from "@/features/goal-map/lib/frame-header";
import {
	isPointInPolygon,
	toFramePolygon,
	type FramePoint,
} from "@/features/goal-map/lib/frame-polygon";
import { goalMapMachine } from "@/features/goal-map/lib/goal-map.machine";
import { SEGMENT_COLOR_PALETTE } from "@/features/goal-map/lib/map-segment-service";
import {
	DEFAULT_COLOR,
	getColorByValue,
	type TailwindColor,
} from "@/features/kit/components/color-picker";
import { ConceptMapCanvas } from "@/features/kit/components/concept-map-canvas";
import { SearchNodesPanel } from "@/features/kit/components/search-nodes-panel";
import { getLayoutedElements } from "@/features/kit/lib/layout";
import type { Node, Edge } from "@/features/learner-map/lib/comparator";
import { useRpcMutation, useRpcQuery } from "@/hooks/use-rpc-query";
import { useStableSerializedValue } from "@/hooks/use-stable-serialized-value";
import { toast } from "@/lib/error-toast";
import { getErrorDetails } from "@/lib/error-types";
import { areNodesConnected } from "@/lib/react-flow-types";
import { randomString } from "@/lib/utils";
import { GoalMapRpc } from "@/server/rpc/goal-map";
import { KitRpc } from "@/server/rpc/kit";
import { TopicRpc } from "@/server/rpc/topic";

const MaterialDialog = lazy(() =>
	import("@/features/goal-map/components/material-dialog").then((m) => ({
		default: m.MaterialDialog,
	})),
);

const routeApi = getRouteApi("/dashboard/goal-map/$goalMapId");

/** Gap between a pen-drawn outline and its frame box, in flow px. */
const PEN_FRAME_PADDING = 12;

export function GoalMapEditor() {
	const { getViewport, getNodes, zoomIn, zoomOut, fitView, setCenter } = useReactFlow();
	const { goalMapId } = routeApi.useParams();
	const navigate = useNavigate();
	const isNewMap = goalMapId === "new";

	const [snapshot, send] = useMachine(goalMapMachine);

	const nodes = snapshot.context.nodes;
	const edges = snapshot.context.edges;

	const { data: existing } = useRpcQuery({
		...GoalMapRpc.getGoalMap({ goalMapId }),
		enabled: !isNewMap,
	});
	const { data: segments } = useRpcQuery({
		...GoalMapRpc.listSegments({ goalMapId }),
		enabled: !isNewMap,
	});
	// The editor works on one segmentation design at a time: the canvas frames,
	// the Review preview and the Segments dialog all follow this configuration.
	const { data: segmentConfigsData } = useRpcQuery({
		...GoalMapRpc.listSegmentConfigs({ goalMapId }),
		enabled: !isNewMap,
	});
	const configs = useMemo(() => segmentConfigsData ?? [], [segmentConfigsData]);
	const [activeConfigId, setActiveConfigId] = useAtom(activeSegmentConfigIdAtom);
	const activeConfig =
		configs.find((config) => config.id === activeConfigId) ?? configs[0] ?? null;
	useEffect(() => {
		// Seed the selection once; a freshly created configuration is already
		// selected and must not be replaced while its refetch is in flight.
		if (activeConfigId || configs.length === 0) return;
		setActiveConfigId(configs[0].id);
	}, [configs, activeConfigId, setActiveConfigId]);
	const activeSegments = useMemo(
		() =>
			(segments ?? []).filter((segment) =>
				segment.configId
					? segment.configId === activeConfig?.id
					: activeConfig?.id === configs[0]?.id,
			),
		[segments, activeConfig, configs],
	);
	const { data: topics, isLoading: topicsLoading } = useRpcQuery(TopicRpc.listTopics());
	const { data: kitStatus } = useRpcQuery({
		...KitRpc.getKitStatus(goalMapId),
		enabled: !isNewMap,
	});

	const [segmentsOpen, setSegmentsOpen] = useState(false);
	const [penMode, setPenMode] = useState(false);

	// â”€â”€ Student review mode â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
	// Preview of exactly what the student sees in the learner-map editor: no
	// segment frames, the same segment pill bar, one segment at a time. The
	// canvas is read-only so teachers can verify their segmentation before
	// assigning without accidentally modifying the map.
	const [reviewMode, setReviewMode] = useState(false);
	const [reviewSegmentId, setReviewSegmentId] = useState<string | null>(null);
	const reviewSegment =
		reviewSegmentId != null
			? (activeSegments.find((s) => s.id === reviewSegmentId) ?? null)
			: null;
	const reviewHiddenIds = useMemo(() => {
		const hidden = new Set<string>();
		if (reviewMode && reviewSegment) {
			const activeIds = new Set(reviewSegment.nodeIds);
			for (const segment of activeSegments) {
				for (const nodeId of segment.nodeIds) {
					if (!activeIds.has(nodeId)) hidden.add(nodeId);
				}
			}
		}
		return hidden;
	}, [reviewMode, reviewSegment, activeSegments]);
	const startReview = useCallback(() => {
		setReviewSegmentId(null);
		setReviewMode(true);
	}, []);

	// ── Simple UI state (local) ──────────────────────────────
	const [conceptDialogOpen, setConceptDialogOpen] = useAtom(conceptDialogOpenAtom);
	const [linkDialogOpen, setLinkDialogOpen] = useAtom(linkDialogOpenAtom);
	const [searchOpen, setSearchOpen] = useAtom(searchOpenAtom);
	const [, setContextMenu] = useAtom(contextMenuAtom);
	const [editNode, setEditNode] = useAtom(editNodeAtom);
	const [materialImages, setMaterialImages] = useAtom(imagesAtom);
	const materialText = useAtomValue(materialTextAtom);
	const setMaterialText = useSetAtom(materialTextAtom);
	const materialDialogOpen = useAtomValue(materialDialogOpenAtom);

	const {
		saveMeta,
		updateMeta,
		saveOpen,
		setSaveOpen,
		saveAsOpen,
		setSaveAsOpen,
		saveError,
		setSaveError,
		clearError,
		saveWarnings,
		clearWarnings,
		addWarning,
		setLastSavedSnapshot,
		generateNewId,
	} = useSaveDialog();

	const saveGoalMapMutation = useRpcMutation(GoalMapRpc.saveGoalMap(), {
		operation: "save goal map",
	});
	const saving = saveGoalMapMutation.isPending;

	// Segment frame edits (rename/recolor) persist straight to the segment.
	const queryClient = useQueryClient();
	const saveSegmentMutation = useRpcMutation(GoalMapRpc.saveSegment(), {
		operation: "save segment",
		showSuccess: true,
		successMessage: "Segment updated",
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: GoalMapRpc.segments() });
		},
	});

	// ── Load initial graph state ──────────────────────────────
	useEffect(() => {
		if (!isNewMap) return;
		send({ type: "LOADED", data: { nodes: [], edges: [] } });
	}, [isNewMap, send]);

	useEffect(() => {
		if (!existing) return;
		const loadedNodes = Array.isArray(existing.nodes) ? existing.nodes : [];
		const loadedEdges = Array.isArray(existing.edges) ? existing.edges : [];
		// Frames are stored with zIndex -1 so they render beneath edges; make
		// sure any frame loaded from the database keeps that stacking.
		const normalizedNodes = loadedNodes.map((n) =>
			n.type === "group" ? { ...n, zIndex: -1 } : n,
		);
		send({ type: "LOADED", data: { nodes: normalizedNodes, edges: loadedEdges } });
		updateMeta({
			topicId: typeof existing.topicId === "string" ? existing.topicId : "",
			name: typeof existing.title === "string" ? existing.title : "",
			description: typeof existing.description === "string" ? existing.description : "",
		});
		setMaterialText(typeof existing.materialText === "string" ? existing.materialText : "");
		setMaterialImages(
			typeof existing.materialImages === "object" && Array.isArray(existing.materialImages)
				? existing.materialImages
				: [],
		);
		setLastSavedSnapshot(JSON.stringify({ nodes: loadedNodes, edges: loadedEdges }));
	}, [existing, send, updateMeta, setMaterialText, setMaterialImages, setLastSavedSnapshot]);

	const stableNodes = useStableSerializedValue(nodes);
	const stableEdges = useStableSerializedValue(edges);

	const [selectedIdSet, setSelectedIdSet] = useState<Set<string>>(() => new Set());

	// Segment frames persist their dragged/resized bounds to the segment
	// record when the gesture ends (see onNodesChange frame handling below).
	const saveFrameMutation = useRpcMutation(GoalMapRpc.saveSegment(), {
		operation: "save segment frame",
		showSuccess: false,
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: GoalMapRpc.segments() });
		},
	});

	// Deleting a frame's trash button removes the whole segment (soft delete),
	// same as the Segment dialog.
	const deleteFrameMutation = useRpcMutation(GoalMapRpc.deleteSegment(), {
		operation: "delete segment",
		showSuccess: true,
		successMessage: "Segment deleted",
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: GoalMapRpc.segments() });
		},
	});

	const persistFrameBounds = useCallback(
		(segmentId: string, bounds: { x: number; y: number; w: number; h: number }) => {
			const segment = segments?.find((s) => s.id === segmentId);
			if (!segment) return;
			saveFrameMutation.mutate({
				goalMapId,
				id: segment.id,
				name: segment.name,
				type: segment.type,
				orderIndex: segment.orderIndex,
				color: segment.color ?? undefined,
				nodeIds: segment.nodeIds,
				frameBounds: bounds,
			});
		},
		[segments, goalMapId, saveFrameMutation],
	);

	// ── Graph change handlers ─────────────────────────────────
	const onNodesChange = useCallback(
		(changes: import("@xyflow/react").NodeChange<Node>[]) => {
			// Select changes stay in local state so undo history stays clean;
			// everything else goes through SET_NODES into the machine.
			const selectChanges = changes.filter((c) => c.type === "select");
			if (selectChanges.length > 0) {
				setSelectedIdSet((prev) => {
					const next = new Set(prev);
					for (const change of selectChanges) {
						if (change.selected) {
							next.add(change.id);
						} else {
							next.delete(change.id);
						}
					}
					return next;
				});
			}
			const isFrameChange = (
				c: import("@xyflow/react").NodeChange<Node>,
			): c is import("@xyflow/react").NodeChange<Node> & { id: string } =>
				"id" in c && typeof c.id === "string" && c.id.startsWith("segment-frame-");
			const frameChanges = changes.filter((c) => c.type !== "select" && isFrameChange(c));

			// Frame moves/resizes update local bounds state (not the machine);
			// they persist to the segment when the gesture ends.
			if (frameChanges.length > 0) {
				setFrameBounds((prev) => {
					const next = { ...prev };
					let persistedId: string | null = null;
					for (const change of frameChanges) {
						const segmentId = change.id.slice("segment-frame-".length);
						const current = next[segmentId] ?? { x: 0, y: 0, w: 200, h: 140 };
						if (change.type === "position" && change.position) {
							next[segmentId] = {
								...current,
								x: change.position.x,
								y: change.position.y,
							};
							if (change.dragging === false) persistedId = segmentId;
						} else if (change.type === "dimensions" && change.dimensions) {
							next[segmentId] = {
								...current,
								w: change.dimensions.width ?? current.w,
								h: change.dimensions.height ?? current.h,
							};
							if (change.resizing === false) persistedId = segmentId;
						}
					}
					if (persistedId) persistFrameBounds(persistedId, next[persistedId]);
					return next;
				});
			}

			const other = changes.filter((c) => c.type !== "select" && !isFrameChange(c));
			if (other.length === 0) return;
			const next = applyNodeChanges(other, stableNodes);
			send({ type: "SET_NODES", nodes: next });
		},
		[stableNodes, send, persistFrameBounds],
	);

	const onEdgesChange = useCallback(
		(changes: import("@xyflow/react").EdgeChange<Edge>[]) => {
			const next = applyEdgeChanges(changes, stableEdges);
			send({ type: "SET_EDGES", edges: next });
		},
		[stableEdges, send],
	);

	const onConnect = useCallback(
		(params: Connection) => {
			if (params.source === params.target) {
				toast.error("Cannot connect a node to itself");
				return;
			}
			if (areNodesConnected(stableEdges, params.source, params.target)) {
				toast.error("These nodes are already connected");
				return;
			}
			const sType = stableNodes.find((n) => n.id === params.source)?.type;
			const tType = stableNodes.find((n) => n.id === params.target)?.type;
			const ok =
				(sType === "text" && tType === "connector") ||
				(sType === "connector" && tType === "text");
			if (!ok) {
				toast.error(`Invalid connection: ${sType ?? "unknown"} -> ${tType ?? "unknown"}`);
				return;
			}
			const newEdge = {
				id: `e-${params.source}-${params.target}`,
				source: params.source!,
				target: params.target!,
				type: "floating" as const,
				style: { stroke: "#16a34a", strokeWidth: 3 },
			};
			send({
				type: "SET_EDGES",
				edges: [...stableEdges, newEdge],
			});
		},
		[stableNodes, stableEdges, send],
	);

	const isValidConnectionHandler = useCallback(
		(params: { source: string; target: string }) => {
			if (params.source === params.target) return false;
			if (areNodesConnected(stableEdges, params.source, params.target)) return false;
			const sType = stableNodes.find((n) => n.id === params.source)?.type;
			const tType = stableNodes.find((n) => n.id === params.target)?.type;
			return (
				(sType === "text" && tType === "connector") ||
				(sType === "connector" && tType === "text")
			);
		},
		[stableNodes, stableEdges],
	);

	// ── Viewport controls ─────────────────────────────────────

	const handleZoomIn = useCallback(() => void zoomIn(), [zoomIn]);
	const handleZoomOut = useCallback(() => void zoomOut(), [zoomOut]);
	const handleFit = useCallback(() => void fitView({ padding: 0.2 }), [fitView]);
	const centerMap = useCallback(() => void fitView({ padding: 0.2 }), [fitView]);

	const handleAutoLayout = useCallback(() => {
		const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(
			stableNodes,
			stableEdges,
			"LR",
		);
		send({ type: "SET_NODES", nodes: layoutedNodes });
		send({ type: "SET_EDGES", edges: layoutedEdges });
		setTimeout(() => void fitView({ padding: 0.2 }), 50);
	}, [stableNodes, stableEdges, send, fitView]);

	// ── Node operations ───────────────────────────────────────
	const addTextNode = useCallback(
		(label: string, color: TailwindColor) => {
			if (!label.trim()) return;
			const viewport = getViewport();
			const id = crypto.randomUUID();
			const centerX = viewport ? -viewport.x / viewport.zoom + 400 : 200;
			const centerY = viewport ? -viewport.y / viewport.zoom + 300 : 200;
			const newNode: Node = {
				id,
				type: "text",
				position: { x: centerX + Math.random() * 50, y: centerY + Math.random() * 50 },
				data: { label: label.trim(), color: color.value },
			};
			send({
				type: "SET_NODES",
				nodes: [...stableNodes, newNode],
			});
		},
		[stableNodes, getViewport, send],
	);

	const addConnectorNode = useCallback(
		(label: string) => {
			if (!label.trim()) return;
			const viewport = getViewport();
			const id = crypto.randomUUID();
			const centerX = viewport ? -viewport.x / viewport.zoom + 400 : 300;
			const centerY = viewport ? -viewport.y / viewport.zoom + 300 : 250;
			const newNode: Node = {
				id,
				type: "connector",
				position: { x: centerX + Math.random() * 50, y: centerY + Math.random() * 50 },
				data: { label: label.trim() },
			};
			send({
				type: "SET_NODES",
				nodes: [...stableNodes, newNode],
			});
		},
		[stableNodes, getViewport, send],
	);

	const handleDeleteSelected = useCallback(() => {
		// A selected frame is never destroyed outright: Delete releases its
		// member nodes (same as Unframe) so they never lose their positions.
		const selectedGroups = new Set(
			stableNodes
				.filter((n) => selectedIdSet.has(n.id) && n.type === "group")
				.map((n) => n.id),
		);
		const selectedNodes = new Set(
			stableNodes
				.filter((n) => selectedIdSet.has(n.id) && n.type !== "group")
				.map((n) => n.id),
		);

		let nextNodes: Node[] = stableNodes;
		if (selectedGroups.size > 0) {
			const groupPositions = new Map(
				stableNodes.filter((n) => n.type === "group").map((n) => [n.id, n.position]),
			);
			nextNodes = nextNodes
				.filter((n) => !selectedGroups.has(n.id))
				.map((n) => {
					if (!n.parentId || !selectedGroups.has(n.parentId)) return n;
					const parent = groupPositions.get(n.parentId);
					const { parentId: _removedParentId, ...rest } = n;
					return {
						...rest,
						position: {
							x: n.position.x + (parent?.x ?? 0),
							y: n.position.y + (parent?.y ?? 0),
						},
					};
				});
		}

		if (selectedNodes.size === 0 && selectedGroups.size === 0) return;
		if (selectedNodes.size > 0) {
			nextNodes = nextNodes.filter((n) => !selectedNodes.has(n.id));
		}
		const nextEdges = stableEdges.filter((e) => {
			if (selectedGroups.has(e.source) || selectedGroups.has(e.target)) return false;
			return !selectedNodes.has(e.source) && !selectedNodes.has(e.target);
		});
		send({
			type: "DELETE_SELECTED",
			nodes: nextNodes,
			edges: nextEdges,
		});
		setSelectedIdSet((prev) => {
			const next = new Set(prev);
			for (const id of selectedNodes) next.delete(id);
			for (const id of selectedGroups) next.delete(id);
			return next;
		});
	}, [stableNodes, stableEdges, selectedIdSet, send]);

	const selectNode = useCallback(
		(nodeId: string) => {
			const node = stableNodes.find((n) => n.id === nodeId);
			if (node) {
				void setCenter(node.position.x + 75, node.position.y + 25, {
					zoom: 1.5,
					duration: 500,
				});
			}
		},
		[stableNodes, setCenter],
	);

	// ── Segment frames ──────────────────────────────────────────
	// Interactive frames drawn behind the nodes so teachers and admins can see
	// which nodes belong to which segment. Bounds come from the segment record
	// (persisted when the teacher drags/resizes the frame); when none are
	// stored the box auto-fits to its member nodes. Frames are synthetic —
	// they are never written into the saved map JSON.
	const [frameBounds, setFrameBounds] = useState<
		Record<string, { x: number; y: number; w: number; h: number }>
	>({});
	useEffect(() => {
		if (!segments) return;
		// Sync from server: stored bounds win; keep in-flight local edits only
		// for segments whose stored bounds are still null.
		setFrameBounds((prev) => {
			const next: typeof prev = {};
			for (const segment of segments) {
				if (segment.frameBounds) next[segment.id] = segment.frameBounds;
				else if (prev[segment.id]) next[segment.id] = prev[segment.id];
			}
			return next;
		});
	}, [segments]);

	const segmentFrameNodes = useMemo(() => {
		const list = activeSegments;
		if (list.length === 0) return [];
		const rfNodes = getNodes();
		const measured = (id: string) => {
			const rfNode = rfNodes.find((n) => n.id === id);
			return { w: rfNode?.measured?.width ?? 150, h: rfNode?.measured?.height ?? 60 };
		};
		const PADDING = 28;
		const layout = list.map((segment) => {
			const stored = frameBounds[segment.id];
			if (stored) {
				return {
					segment,
					position: { x: stored.x, y: stored.y },
					style: { width: stored.w, height: stored.h },
				};
			}
			const members = segment.nodeIds
				.map((id) => stableNodes.find((n) => n.id === id))
				.filter((n): n is Node => !!n && !n.parentId);
			if (members.length === 0) return null;
			const minX = Math.min(...members.map((n) => n.position.x));
			const minY = Math.min(...members.map((n) => n.position.y));
			const maxX = Math.max(...members.map((n) => n.position.x + measured(n.id).w));
			const maxY = Math.max(...members.map((n) => n.position.y + measured(n.id).h));
			return {
				segment,
				position: { x: minX - PADDING, y: minY - PADDING },
				style: { width: maxX - minX + PADDING * 2, height: maxY - minY + PADDING * 2 + 28 },
			};
		});
		const placed = layout.filter((l) => l !== null);
		// Overlapping frames (the two models segment the same concepts) would
		// stack their header chips on the same line; push colliding chips up.
		const headerOffsets = assignHeaderOffsets(
			placed.map((l) => ({
				x: l.position.x,
				y: l.position.y,
				width: l.style.width,
				height: l.style.height,
			})),
		);
		return placed.map(({ segment, position, style }, placedIndex) => {
			const frameNode = {
				id: `segment-frame-${segment.id}`,
				type: "segmentFrame",
				// Frames must stay beneath edges and regular nodes (same layer as
				// manual group frames).
				zIndex: -1,
				position,
				style,
				// Declared dimensions (in addition to style) so React Flow treats
				// the frame as measured immediately. Frame dimension changes are
				// filtered out of onNodesChange (never applied back via
				// applyNodeChanges), so the node would otherwise never receive a
				// measured size: it would stay visibility:hidden and its drags
				// would be rejected with React Flow error #015.
				width: style.width,
				height: style.height,
				measured: { width: style.width, height: style.height },
				selected: selectedIdSet.has(`segment-frame-${segment.id}`),
				data: {
					label: segment.name,
					color:
						segment.color ??
						SEGMENT_COLOR_PALETTE[placedIndex % SEGMENT_COLOR_PALETTE.length],
					model: segment.type,
					headerOffset: headerOffsets[placedIndex],
					onDelete: () => {
						const segmentName = segment.name || "this segment";
						if (
							!window.confirm(
								`Delete segment "${segmentName}"? Its nodes stay on the map.`,
							)
						)
							return;
						deleteFrameMutation.mutate({ id: segment.id });
					},
				},
				draggable: true,
				selectable: true,
				deletable: false,
				connectable: false,
			} as Node;
			return frameNode;
		});
	}, [activeSegments, frameBounds, stableNodes, getNodes, selectedIdSet]);

	// ── Blueprint-style groups ──────────────────────────────────
	// Selection lives in local state (selectedIdSet) and is injected into the
	// canvas nodes; the machine keeps nodes selection-free for a clean undo
	// history and saved JSON.
	const canvasNodes = useMemo(() => {
		// Review mode renders exactly the student's view: segment frames are
		// gone and only the active segment's concepts remain (presentation
		// only — the machine state and saved map are untouched).
		if (reviewMode) {
			return stableNodes.filter((n) => !reviewHiddenIds.has(n.id));
		}
		return [
			...stableNodes.map((n) => (selectedIdSet.has(n.id) ? { ...n, selected: true } : n)),
			...segmentFrameNodes.map((n) =>
				selectedIdSet.has(n.id) ? { ...n, selected: true } : n,
			),
		];
	}, [stableNodes, selectedIdSet, segmentFrameNodes, reviewMode, reviewHiddenIds]);
	const canvasEdges = useMemo(() => {
		if (reviewMode && reviewHiddenIds.size > 0) {
			return stableEdges.filter(
				(e) => !reviewHiddenIds.has(e.source) && !reviewHiddenIds.has(e.target),
			);
		}
		return stableEdges;
	}, [stableEdges, reviewMode, reviewHiddenIds]);

	// Follow the same behavior as the student editor: fit the viewport to the
	// active segment whenever review mode starts or the segment changes.
	useEffect(() => {
		if (!reviewMode) return;
		const timer = setTimeout(() => void fitView({ padding: 0.2, duration: 400 }), 80);
		return () => clearTimeout(timer);
	}, [reviewMode, reviewSegmentId, fitView]);
	const groupSelection = useMemo(() => {
		let concepts = 0;
		let hasGroup = false;
		for (const id of selectedIdSet) {
			const node = stableNodes.find((n) => n.id === id);
			if (!node) continue;
			if (node.type === "group") {
				hasGroup = true;
			} else if (
				(node.type === "text" || node.type === "image" || node.type === "connector") &&
				!node.parentId
			) {
				concepts++;
			}
		}
		return { concepts, hasGroup };
	}, [selectedIdSet, stableNodes]);

	const handleUpdateNodeData = useCallback(
		(id: string, data: Record<string, unknown>) => {
			// Segment frames are derived (not machine nodes): persist their
			// label/color edits back to the segment record instead.
			if (id.startsWith("segment-frame-")) {
				const segmentId = id.slice("segment-frame-".length);
				const segment = segments?.find((s) => s.id === segmentId);
				if (!segment) return;
				const nextName =
					typeof data.label === "string" && data.label.trim()
						? data.label.trim()
						: segment.name;
				// saveSegment overwrites every field, so always send the full record.
				saveSegmentMutation.mutate({
					goalMapId,
					id: segment.id,
					name: nextName,
					type: segment.type,
					orderIndex: segment.orderIndex,
					color: typeof data.color === "string" ? data.color : (segment.color ?? null),
					nodeIds: [...segment.nodeIds],
				});
				return;
			}
			send({
				type: "SET_NODES",
				nodes: stableNodes.map((n) =>
					n.id === id ? { ...n, data: { ...n.data, ...data } } : n,
				),
			});
		},
		[stableNodes, send, segments, saveSegmentMutation, goalMapId],
	);

	const createGroupFromSelection = useCallback(() => {
		const selected = stableNodes.filter(
			(n) =>
				selectedIdSet.has(n.id) &&
				!n.parentId &&
				(n.type === "text" || n.type === "image" || n.type === "connector"),
		);
		if (selected.length < 1) return;

		const rfNodes = getNodes();
		const measured = (id: string) => {
			const rfNode = rfNodes.find((n) => n.id === id);
			return { w: rfNode?.measured?.width ?? 150, h: rfNode?.measured?.height ?? 60 };
		};

		const PADDING = 28;
		const HEADER = 40;
		const minX = Math.min(...selected.map((n) => n.position.x));
		const minY = Math.min(...selected.map((n) => n.position.y));
		const maxX = Math.max(...selected.map((n) => n.position.x + measured(n.id).w));
		const maxY = Math.max(...selected.map((n) => n.position.y + measured(n.id).h));
		const groupId = `group-${crypto.randomUUID()}`;
		const groupCount = stableNodes.filter((n) => n.type === "group").length;
		const color = SEGMENT_COLOR_PALETTE[groupCount % SEGMENT_COLOR_PALETTE.length];

		const groupNode: Node = {
			id: groupId,
			type: "group",
			// Frames must stay beneath edges and regular nodes so clicks that
			// land on an edge path still select what is visually on top.
			zIndex: -1,
			position: { x: minX - PADDING, y: minY - PADDING },
			style: {
				width: maxX - minX + PADDING * 2,
				height: maxY - minY + PADDING * 2 + HEADER,
			},
			data: { label: `Frame ${groupCount + 1}`, color },
			deletable: false,
		} as Node;

		const selectedIdLookup = new Set(selected.map((n) => n.id));
		const nextNodes: Node[] = [
			groupNode,
			...stableNodes.map((n) => {
				if (!selectedIdLookup.has(n.id)) return n;
				return {
					...n,
					parentId: groupId,
					position: {
						x: n.position.x - groupNode.position.x,
						y: n.position.y - groupNode.position.y,
					},
				};
			}),
		];
		send({ type: "SET_NODES", nodes: nextNodes });
		setSelectedIdSet(new Set());
		toast.success("Frame created");
	}, [selectedIdSet, stableNodes, getNodes, send]);

	// A frame drawn point by point with the Pen tool. The outline becomes the
	// frame's polygon; every unparented node whose center falls inside it joins
	// the frame, which is the same membership wrapping a selection produces.
	const createFrameFromOutline = useCallback(
		(drawn: FramePoint[]) => {
			setPenMode(false);
			const frame = toFramePolygon(drawn, PEN_FRAME_PADDING);
			if (!frame) {
				toast.error("Draw a closed shape with at least 3 points");
				return;
			}

			const rfNodes = getNodes();
			const measured = (id: string) => {
				const rfNode = rfNodes.find((n) => n.id === id);
				return { w: rfNode?.measured?.width ?? 150, h: rfNode?.measured?.height ?? 60 };
			};
			const members = stableNodes.filter(
				(n) =>
					!n.parentId &&
					(n.type === "text" || n.type === "image" || n.type === "connector") &&
					isPointInPolygon(
						{
							x: n.position.x + measured(n.id).w / 2,
							y: n.position.y + measured(n.id).h / 2,
						},
						drawn,
					),
			);

			const groupId = `group-${crypto.randomUUID()}`;
			const groupCount = stableNodes.filter((n) => n.type === "group").length;
			const color = SEGMENT_COLOR_PALETTE[groupCount % SEGMENT_COLOR_PALETTE.length];
			const groupNode: Node = {
				id: groupId,
				type: "group",
				// Frames stay beneath edges and regular nodes, like the rectangle
				// frames created from a selection.
				zIndex: -1,
				position: { x: frame.x, y: frame.y },
				style: { width: frame.width, height: frame.height },
				data: {
					label: `Frame ${groupCount + 1}`,
					color,
					points: frame.points,
				},
				deletable: false,
			} as Node;

			const memberIds = new Set(members.map((n) => n.id));
			const nextNodes: Node[] = [
				groupNode,
				...stableNodes.map((n) =>
					memberIds.has(n.id)
						? {
								...n,
								parentId: groupId,
								position: {
									x: n.position.x - groupNode.position.x,
									y: n.position.y - groupNode.position.y,
								},
							}
						: n,
				),
			];
			send({ type: "SET_NODES", nodes: nextNodes });
			setSelectedIdSet(new Set([groupId]));
			toast.success(
				members.length > 0
					? `Frame created with ${members.length} node${members.length === 1 ? "" : "s"}`
					: "Frame created",
			);
		},
		[stableNodes, getNodes, send],
	);

	const ungroupSelected = useCallback(() => {
		const groupIds = new Set(
			stableNodes
				.filter((n) => selectedIdSet.has(n.id) && n.type === "group")
				.map((n) => n.id),
		);
		if (groupIds.size === 0) return;

		const nextNodes: Node[] = stableNodes
			.filter((n) => !groupIds.has(n.id))
			.map((n) => {
				if (!n.parentId || !groupIds.has(n.parentId)) return n;
				const parent = stableNodes.find((p) => p.id === n.parentId);
				const { parentId: _removedParentId, ...rest } = n;
				return {
					...rest,
					position: {
						x: n.position.x + (parent?.position.x ?? 0),
						y: n.position.y + (parent?.position.y ?? 0),
					},
				};
			});
		send({ type: "SET_NODES", nodes: nextNodes });
		setSelectedIdSet((prev) => {
			const next = new Set(prev);
			for (const id of groupIds) next.delete(id);
			return next;
		});
	}, [selectedIdSet, stableNodes, send]);

	// ── Save ──────────────────────────────────────────────────
	const doSave = useCallback(
		(meta: { topicId: string; name: string; description?: string }, newGoalMapId?: string) => {
			setSaveError(null);
			const targetGoalMapId =
				newGoalMapId ?? (goalMapId === "new" ? randomString() : goalMapId);
			const isCreatingNewMap = goalMapId === "new" || newGoalMapId !== undefined;
			// The API rejects an empty description (it is optional, but NonEmpty
			// when present), so an untouched description field must travel as
			// "no description". Falling back to the loaded meta also keeps an
			// existing map's description intact when a plain save never offers
			// the field.
			const description = (meta.description ?? saveMeta.description)?.trim() || undefined;

			const saveParams = {
				goalMapId: targetGoalMapId,
				title: meta.name,
				description,
				topicId: meta.topicId || undefined,
				nodes: stableNodes,
				edges: stableEdges,
				materialText: materialText || undefined,
				materialImages: materialImages.length > 0 ? materialImages : undefined,
				publish: !isCreatingNewMap && !!kitStatus?.exists,
				// Save As: the new map starts with the source's configurations and
				// segments, so it can be assigned without rebuilding its designs.
				copySegmentsFrom: newGoalMapId ? goalMapId : undefined,
			};

			saveGoalMapMutation.mutate(saveParams, {
				onSuccess: (result) => {
					setLastSavedSnapshot(
						JSON.stringify({ nodes: stableNodes, edges: stableEdges }),
					);
					if (
						result &&
						typeof result === "object" &&
						"published" in result &&
						result.published
					) {
						toast.success("Goal map and student activity saved successfully!");
					}
					if (isCreatingNewMap) {
						void navigate({
							to: "/dashboard/goal-map/$goalMapId",
							params: { goalMapId: targetGoalMapId },
							replace: goalMapId === "new",
						});
					}
				},
				onError: (error) => {
					const details = getErrorDetails(error);
					const message = details.message;
					if (/unauthorized|forbidden/i.test(message)) {
						addWarning(
							"Saved locally (not signed in). Changes are only on this device.",
						);
						setLastSavedSnapshot(
							JSON.stringify({ nodes: stableNodes, edges: stableEdges }),
						);
						if (isCreatingNewMap) {
							void navigate({
								to: "/dashboard/goal-map/$goalMapId",
								params: { goalMapId: targetGoalMapId },
								replace: goalMapId === "new",
							});
						}
					} else if (details.category === "network") {
						setSaveError(
							"Could not reach the server. Make sure the dev server and database are running (pnpm run dev), then save again.",
						);
					} else {
						setSaveError(message);
					}
				},
			});
		},
		[
			goalMapId,
			stableNodes,
			stableEdges,
			materialText,
			materialImages,
			saveMeta,
			saveGoalMapMutation,
			setSaveError,
			addWarning,
			setLastSavedSnapshot,
			navigate,
			kitStatus,
		],
	);

	// ── Context menu handlers ─────────────────────────────────
	const handleNodeClick: NodeMouseHandler = useCallback(
		(_event, node) => {
			// Group containers only respond to selection/drag/rename/recolor.
			if (node.type === "group") return;
			const target = _event.target as HTMLElement;
			const nodeElement = target.closest(".react-flow__node") as HTMLElement | null;
			if (nodeElement) {
				const rect = nodeElement.getBoundingClientRect();
				setContextMenu({
					nodeId: node.id,
					nodeType: node.type as "text" | "connector",
					position: { x: rect.left + rect.width / 2, y: rect.top },
				});
			}
		},
		[setContextMenu],
	);

	const handlePaneClick = useCallback(() => {
		setContextMenu(null);
	}, [setContextMenu]);

	const handleEditNodeConfirm = useCallback(
		(data: { label: string; color?: string }) => {
			if (!editNode) return;
			const nextNodes = stableNodes.map((n) => {
				if (n.id !== editNode.id) return n;
				if (editNode.type === "text") {
					return {
						...n,
						data: { ...n.data, label: data.label, color: data.color ?? n.data.color },
					};
				}
				return { ...n, data: { ...n.data, label: data.label } };
			});
			send({
				type: "SET_NODES",
				nodes: nextNodes,
			});
			setEditNode(null);
		},
		[editNode, stableNodes, send, setEditNode],
	);

	// ── Keyboard shortcuts ────────────────────────────────────
	const handleUndo = useCallback(() => send({ type: "UNDO" }), [send]);
	const handleRedo = useCallback(() => send({ type: "REDO" }), [send]);

	// Ignore Delete/Backspace while the user is typing in an input, textarea,
	// or contenteditable element so text editing never deletes map nodes.
	const readOnlyTyping = useCallback((e: KeyboardEvent) => {
		const target = e.target as HTMLElement | null;
		if (!target) return false;
		const tag = target.tagName;
		if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
		return target.isContentEditable;
	}, []);

	// React Flow reports the authoritative selection here; mirror it into
	// selectedIdSet so the Frame/Unframe/Delete toolbar state stays correct.
	const handleSelectionChange = useCallback(({ nodes }: { nodes: Node[] }) => {
		setSelectedIdSet(new Set(nodes.map((n) => n.id)));
	}, []);

	useEffect(() => {
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				if (reviewMode) {
					setReviewMode(false);
					return;
				}
				setContextMenu(null);
			}
			// Review mode is read-only: undo/redo/save/delete shortcuts must
			// not touch the map while previewing.
			if (reviewMode) return;
			if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
				e.preventDefault();
				if (saving) return;
				if (isNewMap || !saveMeta.name.trim()) {
					setSaveOpen(true);
				} else {
					doSave({ topicId: saveMeta.topicId, name: saveMeta.name.trim() });
				}
			}
			if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
				e.preventDefault();
				handleUndo();
			}
			if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
				e.preventDefault();
				handleRedo();
			}
			// Delete/Backspace removes the current selection; a selected frame is
			// released (members keep their positions) instead of being destroyed.
			if ((e.key === "Delete" || e.key === "Backspace") && !readOnlyTyping(e)) {
				handleDeleteSelected();
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [
		reviewMode,
		saving,
		doSave,
		saveMeta,
		isNewMap,
		setSaveOpen,
		setContextMenu,
		handleUndo,
		handleRedo,
		handleDeleteSelected,
		readOnlyTyping,
	]);

	// ── Dialogs and handlers ──────────────────────────────────
	const handleAddConcept = useCallback(
		(data: { label: string; color: TailwindColor }) => {
			addTextNode(data.label, data.color);
			setConceptDialogOpen(false);
		},
		[addTextNode, setConceptDialogOpen],
	);

	const handleAddLink = useCallback(
		(data: { label: string }) => {
			addConnectorNode(data.label);
			setLinkDialogOpen(false);
		},
		[addConnectorNode, setLinkDialogOpen],
	);

	const onConnectEnd = useCallback(() => {
		setContextMenu(null);
	}, [setContextMenu]);

	const handleSaveAs = useCallback(
		(meta: { topicId: string; name: string; description?: string }) => {
			const newId = generateNewId();
			doSave(meta, newId);
			setSaveAsOpen(false);
			updateMeta(meta);
		},
		[doSave, generateNewId, setSaveAsOpen, updateMeta],
	);

	const canUndo = snapshot.context.pointer > 0;
	const canRedo = snapshot.context.pointer < snapshot.context.history.length - 1;

	return (
		<div className="h-full relative">
			<AddConceptDialog
				open={conceptDialogOpen}
				defaultColor={DEFAULT_COLOR}
				onCancel={() => setConceptDialogOpen(false)}
				onConfirm={handleAddConcept}
			/>
			<AddLinkDialog
				open={linkDialogOpen}
				onCancel={() => setLinkDialogOpen(false)}
				onConfirm={handleAddLink}
			/>
			<AddConceptDialog
				open={editNode?.type === "text"}
				editMode
				initialLabel={editNode?.type === "text" ? editNode.label : ""}
				initialColor={
					editNode?.type === "text" && editNode.color
						? getColorByValue(editNode.color)
						: undefined
				}
				onCancel={() => setEditNode(null)}
				onConfirm={(data) =>
					handleEditNodeConfirm({ label: data.label, color: data.color?.value })
				}
			/>
			<AddLinkDialog
				open={editNode?.type === "connector"}
				editMode
				initialLabel={editNode?.type === "connector" ? editNode.label : ""}
				onCancel={() => setEditNode(null)}
				onConfirm={(data) => handleEditNodeConfirm(data)}
			/>
			{materialDialogOpen && (
				<Suspense fallback={null}>
					<MaterialDialog
						key={`${materialText.slice(0, 50)}-${materialImages.length}`}
						goalMapId={goalMapId}
						materialText={materialText}
						materialImages={materialImages}
					/>
				</Suspense>
			)}
			<SaveDialog
				open={saveOpen}
				saving={saving}
				topics={topics ?? []}
				topicsLoading={topicsLoading}
				defaultTopicId={saveMeta.topicId}
				defaultName={saveMeta.name}
				onCancel={() => setSaveOpen(false)}
				onConfirm={async (meta) => {
					doSave(meta);
					setSaveOpen(false);
					updateMeta(meta);
				}}
			/>
			<SaveDialog
				open={saveAsOpen}
				saving={saving}
				topics={topics ?? []}
				topicsLoading={topicsLoading}
				defaultTopicId={saveMeta.topicId}
				defaultName={saveMeta.name ? `${saveMeta.name} (copy)` : ""}
				defaultDescription={saveMeta.description}
				onCancel={() => setSaveAsOpen(false)}
				onConfirm={handleSaveAs}
			/>

			{!isNewMap && (
				<SegmentManagerDialog
					isOpen={segmentsOpen}
					onOpenChange={setSegmentsOpen}
					goalMapId={goalMapId}
					nodes={nodes}
				/>
			)}

			<div className="absolute top-20 left-4 z-20 max-w-md">
				<WarningsPanel warnings={saveWarnings} onClear={clearWarnings} />
				{saveError ? (
					<WarningsPanel
						warnings={[saveError]}
						variant="error"
						onClear={clearError}
						className="mt-2"
					/>
				) : null}
			</div>

			<div className="border-t-[0.5px] -mx-4 bg-card relative h-full overflow-hidden">
				<ConceptMapCanvas
					nodes={canvasNodes}
					edges={canvasEdges}
					onNodesChange={onNodesChange}
					onEdgesChange={onEdgesChange}
					onConnect={onConnect}
					onConnectEnd={onConnectEnd}
					isValidConnection={isValidConnectionHandler}
					onNodeClick={handleNodeClick}
					onPaneClick={handlePaneClick}
					onUpdateNodeData={handleUpdateNodeData}
					onSelectionChange={handleSelectionChange}
					readOnly={reviewMode}
				>
					<SearchNodesPanel
						open={searchOpen}
						nodes={stableNodes}
						onClose={() => setSearchOpen(false)}
						onSelectNode={selectNode}
					/>
				</ConceptMapCanvas>

				{penMode && !reviewMode && (
					<PenFrameOverlay
						onComplete={createFrameFromOutline}
						onCancel={() => setPenMode(false)}
					/>
				)}

				{!reviewMode && configs.length > 0 && (
					<div className="absolute top-3 left-4 z-20 flex items-center gap-2 rounded-lg border bg-white/90 px-2 py-1 shadow-sm backdrop-blur-sm">
						<span className="text-muted-foreground text-xs font-medium">
							Konfigurasi
						</span>
						<Select value={activeConfig?.id ?? ""} onValueChange={setActiveConfigId}>
							<SelectTrigger className="h-7 w-52 text-xs">
								<SelectValue placeholder="Pilih konfigurasi" />
							</SelectTrigger>
							<SelectContent>
								{configs.map((config) => (
									<SelectItem key={config.id} value={config.id}>
										{config.name}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
				)}

				{reviewMode ? (
					<div className="absolute top-3 left-1/2 z-20 flex max-w-[92%] -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 rounded-xl border bg-white/90 p-1.5 shadow-lg backdrop-blur-sm">
						{activeSegments.map((segment, index) => (
							<button
								key={segment.id}
								type="button"
								onClick={() => setReviewSegmentId(segment.id)}
								style={
									reviewSegment?.id === segment.id && segment.color
										? {
												backgroundColor: segment.color,
												borderColor: segment.color,
											}
										: undefined
								}
								className={`rounded-lg border border-transparent px-2.5 py-1 text-xs font-medium transition-colors ${
									reviewSegment?.id === segment.id
										? "bg-primary text-primary-foreground"
										: "text-muted-foreground hover:bg-muted"
								}`}
								title="Preview this segment as students see it"
							>
								<span
									className="mr-1.5 inline-block size-2 rounded-full align-middle"
									style={{
										backgroundColor: segment.color ?? "var(--muted-foreground)",
									}}
								/>
								{index + 1}. {segment.name}
							</button>
						))}
						<button
							type="button"
							onClick={() => setReviewSegmentId(null)}
							className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
								reviewSegment === null
									? "bg-primary text-primary-foreground"
									: "text-muted-foreground hover:bg-muted"
							}`}
							title="Show all segments"
						>
							Semua
						</button>
						<span className="mx-1 h-4 w-px bg-border" />
						<button
							type="button"
							onClick={() => setReviewMode(false)}
							className="rounded-lg bg-foreground px-2.5 py-1 text-xs font-medium text-background transition-colors hover:bg-foreground/85"
							title="Back to editing (Esc)"
						>
							Exit Review
						</button>
					</div>
				) : (
					<EditorToolbar
						onUndo={handleUndo}
						onRedo={handleRedo}
						canUndo={canUndo}
						canRedo={canRedo}
						onZoomIn={handleZoomIn}
						onZoomOut={handleZoomOut}
						onFit={handleFit}
						onCenterMap={centerMap}
						onAutoLayout={handleAutoLayout}
						onDelete={handleDeleteSelected}
						onSave={() => doSave({ topicId: saveMeta.topicId, name: saveMeta.name })}
						saving={saving}
						isNewMap={isNewMap}
						goalMapId={goalMapId}
						onDeleted={() =>
							void navigate({ to: "/dashboard/goal-map", replace: true })
						}
						onOpenSegments={() => setSegmentsOpen(true)}
						onToggleReview={
							!isNewMap && activeSegments.length > 0 ? startReview : undefined
						}
						canCreateGroup={groupSelection.concepts >= 1}
						onCreateGroup={createGroupFromSelection}
						canUngroup={groupSelection.hasGroup}
						onUngroup={ungroupSelected}
						penMode={penMode}
						onTogglePen={() => setPenMode((previous) => !previous)}
					/>
				)}
			</div>
		</div>
	);
}

export function GoalMapEditorWrapper() {
	return (
		<ReactFlowProvider>
			<GoalMapEditor />
		</ReactFlowProvider>
	);
}
