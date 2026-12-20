import { useAppHotkeys, useHotkey } from "@tanstack/react-hotkeys";
import { useQueryClient } from "@tanstack/react-query";
import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { useMachine } from "@xstate/react";
import type { Connection, EdgeMouseHandler, NodeMouseHandler, OnNodeDrag } from "@xyflow/react";
import { applyEdgeChanges, applyNodeChanges, ReactFlowProvider, useReactFlow } from "@xyflow/react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { Check, PanelRight, Pencil, Plus, X } from "lucide-react";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, lazy } from "react";

import "@xyflow/react/dist/style.css";
import { SegmentFilterBar } from "@/components/segment-filter-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { AddConceptDialog } from "@/features/goal-map/components/add-concept-dialog";
import { AddLinkDialog } from "@/features/goal-map/components/add-link-dialog";
import {
	EditorOverlayEscapeHotkey,
	EditorOverlayHotkeys,
	GoalMapHotkeyHints,
	GoalMapHotkeysProvider,
} from "@/features/goal-map/components/editor-hotkeys";
import { EditorShortcutsDialog } from "@/features/goal-map/components/editor-shortcuts-dialog";
import { EditorToolbar } from "@/features/goal-map/components/editor-toolbar";
import { PenFrameOverlay } from "@/features/goal-map/components/pen-frame-overlay";
import { SaveDialog, WarningsPanel } from "@/features/goal-map/components/save-dialog";
import { SegmentFrameResizer } from "@/features/goal-map/components/segment-frame-resizer";
import { SegmentManagerDialog } from "@/features/goal-map/components/segment-manager-dialog";
import { SegmentPolygonEditor } from "@/features/goal-map/components/segment-polygon-editor";
import {
	SegmentQuickPanel,
	type PendingSegmentView,
	type SegmentConflictView,
} from "@/features/goal-map/components/segment-quick-panel";
import { SegmentRotateHandle } from "@/features/goal-map/components/segment-rotate-handle";
import { useReviewState } from "@/features/goal-map/hooks/use-review-state";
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
import {
	canRedoEditor,
	canUndoEditor,
	dropActionKind,
	dropRedoTop,
	emptyEditorHistory,
	popRedoAction,
	popUndoAction,
	recordEditorAction,
	type EditorHistory,
} from "@/features/goal-map/lib/editor-history";
import { assignHeaderOffsets } from "@/features/goal-map/lib/frame-header";
import {
	framePointToFlow,
	isPointInPolygon,
	toFramePolygon,
	type FramePoint,
} from "@/features/goal-map/lib/frame-polygon";
import { goalMapMachine } from "@/features/goal-map/lib/goal-map.machine";
import type { MapSegmentOutput } from "@/features/goal-map/lib/map-segment-service";
import { SEGMENT_COLOR_PALETTE } from "@/features/goal-map/lib/segment-colors";
import {
	buildConnectorEndpoints,
	computeAutoLinkIds,
	frameBoundsForNodes,
	padFrameBounds,
	resolveLinkIds,
	resolveSegmentFrameBounds,
	unionFrameBounds,
	type FrameBounds,
} from "@/features/goal-map/lib/segment-draft";
import { planSegmentRestore } from "@/features/goal-map/lib/segment-restore";
import {
	buildSegmentChildren,
	descendantSegmentIds,
	directNodeIdsOf,
	inheritedNodeIdsOf,
} from "@/features/goal-map/lib/segment-tree";
import {
	DEFAULT_COLOR,
	getColorByValue,
	type TailwindColor,
} from "@/features/kit/components/color-picker";
import { ConceptMapCanvas } from "@/features/kit/components/concept-map-canvas";
import { SearchNodesPanel } from "@/features/kit/components/search-nodes-panel";
import { getLayoutedElements } from "@/features/kit/lib/layout";
import { hiddenSegmentNodeIds } from "@/features/kit/lib/segment-visibility";
import type { Node, Edge } from "@/features/learner-map/lib/comparator";
import { isError, unwrap } from "@/hooks/use-rpc-error";
import { useRpcMutation, useRpcQuery } from "@/hooks/use-rpc-query";
import { useStableSerializedValue } from "@/hooks/use-stable-serialized-value";
import { toast } from "@/lib/error-toast";
import { getErrorDetails } from "@/lib/error-types";
import { areNodesConnected } from "@/lib/react-flow-types";
import { randomString } from "@/lib/utils";
import { GoalMapRpc } from "@/server/rpc/goal-map";
import { KitRpc } from "@/server/rpc/kit";
import { ProfileRpc } from "@/server/rpc/profile";
import { TopicRpc } from "@/server/rpc/topic";

const MaterialDialog = lazy(() =>
	import("@/features/goal-map/components/material-dialog").then((m) => ({
		default: m.MaterialDialog,
	})),
);

const routeApi = getRouteApi("/dashboard/goal-map/$goalMapId");

/** Gap between a pen-drawn outline and its frame box, in flow px. */
const PEN_FRAME_PADDING = 12;

type SegmentDraftState = {
	id: string | null;
	name: string;
	color: string;
	/** Concepts this segment owns directly; children's concepts stay theirs. */
	conceptIds: string[];
	linkOverrides: Record<string, boolean>;
	manualFrame: FrameBounds | null;
	/** Free-form outline percentages; null keeps the draft rectangular. */
	polygon: readonly FramePoint[] | null;
	/** Parent for a new child segment; null drafts at the root level. */
	parentId: string | null;
};

type PendingSegmentState = {
	name: string;
	color: string;
	nodeIds: string[];
	frameBounds: FrameBounds | null;
	polygon: readonly FramePoint[] | null;
	parentId: string | null;
};

type SegmentConflictState = {
	nodeId: string;
	segmentId: string;
	segmentName: string;
	pendingIndex?: number;
};

function sameFramePolygon(
	a: readonly FramePoint[] | null | undefined,
	b: readonly FramePoint[] | null | undefined,
): boolean {
	if (!a || !b || a.length !== b.length) return false;
	return a.every((point, index) => point.x === b[index].x && point.y === b[index].y);
}

function cssPixels(value: unknown): number {
	if (typeof value === "number" && Number.isFinite(value)) return value;
	if (typeof value === "string") {
		const parsed = Number.parseFloat(value);
		if (Number.isFinite(parsed)) return parsed;
	}
	return 0;
}

export function GoalMapEditor() {
	const { getViewport, getNodes, zoomIn, zoomOut, zoomTo, fitView, setCenter } = useReactFlow();
	const { goalMapId } = routeApi.useParams();
	const navigate = useNavigate();
	const isNewMap = goalMapId === "new";

	const [snapshot, send] = useMachine(goalMapMachine);

	// One chronological undo/redo log for map edits (machine history) and
	// segment edits (server snapshots), so Mod+Z reverses whichever happened
	// last instead of always reaching for the map history.
	const [editorHistory, setEditorHistory] = useState<EditorHistory>(emptyEditorHistory);
	const editorHistoryRef = useRef(editorHistory);
	editorHistoryRef.current = editorHistory;
	const segmentPastRef = useRef<MapSegmentOutput[][]>([]);
	const segmentFutureRef = useRef<MapSegmentOutput[][]>([]);
	const skipMapHistoryRef = useRef(false);
	const undoInFlightRef = useRef(false);
	const previousMapPointerRef = useRef(snapshot.context.pointer);
	const historyBusyRef = useRef(false);
	// What the current drag started on. Frames are often selected together
	// with their concepts (focusing a segment selects both), and React Flow
	// moves every selected node with the dragged one. The box and its contents
	// must stay independent: dragging a frame moves only the frame, dragging a
	// concept moves only the selected concepts.
	const dragSourceRef = useRef<"frame" | "node" | null>(null);

	// The machine bumps its pointer for every user edit (and never for undo or
	// redo); mirror those into the shared log so redo order stays correct.
	useEffect(() => {
		const pointer = snapshot.context.pointer;
		if (pointer < previousMapPointerRef.current) {
			if (undoInFlightRef.current) {
				undoInFlightRef.current = false;
			} else {
				// LOADED replaced the graph and reset the machine history, so
				// entries recorded against the old graph can no longer be applied.
				editorHistoryRef.current = emptyEditorHistory();
				setEditorHistory(emptyEditorHistory());
				segmentPastRef.current = [];
				segmentFutureRef.current = [];
			}
		} else if (pointer > previousMapPointerRef.current) {
			if (skipMapHistoryRef.current) {
				skipMapHistoryRef.current = false;
			} else {
				segmentFutureRef.current = [];
				setEditorHistory((current) => recordEditorAction(current, "map"));
			}
		}
		previousMapPointerRef.current = pointer;
	}, [snapshot.context.pointer]);

	const forgetSegmentHistory = useCallback(() => {
		segmentPastRef.current = [];
		segmentFutureRef.current = [];
		setEditorHistory((current) => dropActionKind(current, "segment"));
	}, []);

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

	// Snapshot every saved segment before a segment mutation so undo can put
	// names, membership, order, lock, and frame boxes back as they were.
	const recordSegmentAction = useCallback(() => {
		segmentPastRef.current = [...segmentPastRef.current, segments ?? []];
		segmentFutureRef.current = [];
		setEditorHistory((current) => recordEditorAction(current, "segment"));
	}, [segments]);
	const { data: topics, isLoading: topicsLoading } = useRpcQuery(TopicRpc.listTopics());
	const { data: kitStatus } = useRpcQuery({
		...KitRpc.getKitStatus(goalMapId),
		enabled: !isNewMap,
	});
	const { data: currentUser } = useRpcQuery(ProfileRpc.getMe());
	const reviewOwnerId = currentUser?.id ?? null;
	// Review is available on every saved map, even before any segment exists:
	// the preview then simply shows the full map without a segment filter.
	const reviewReady = !isNewMap && reviewOwnerId !== null;

	const [segmentsOpen, setSegmentsOpen] = useState(false);
	const [penMode, setPenMode] = useState(false);
	const [configForm, setConfigForm] = useState<{
		mode: "create" | "rename";
		name: string;
	} | null>(null);
	const [segmentPanelOpen, setSegmentPanelOpen] = useState(
		() => typeof window === "undefined" || window.innerWidth >= 1024,
	);
	const [segmentDraft, setSegmentDraft] = useState<SegmentDraftState | null>(null);
	const [pendingSegments, setPendingSegments] = useState<PendingSegmentState[]>([]);
	const [segmentConflict, setSegmentConflict] = useState<SegmentConflictState | null>(null);
	const [savingSegments, setSavingSegments] = useState(false);
	// Persisted segment frame boxes ({x,y,w,h} per segment id). Declared with
	// the other segment state because the derived frame layout above the fold
	// (draft and container bounds) already reads it.
	const [frameBounds, setFrameBounds] = useState<Record<string, FrameBounds>>({});

	// â”€â”€ Student review mode â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
	// Preview of exactly what the student sees in the learner-map editor: no
	// segment frames, the same segment pill bar, and any combination of
	// segments. The canvas is read-only so teachers can verify their
	// segmentation before assigning without accidentally modifying the map.
	const {
		reviewMode,
		reviewSegmentIds,
		toggleReviewSegment,
		selectAll: selectAllReviewSegments,
		startReview,
		exitReview,
	} = useReviewState({
		goalMapId,
		userId: reviewOwnerId,
		enabled: reviewReady,
		configId: activeConfig?.id ?? null,
		onRestoreConfig: setActiveConfigId,
	});
	const reviewHiddenIds = useMemo(
		() =>
			reviewMode
				? hiddenSegmentNodeIds(
						activeSegments,
						reviewSegmentIds,
						nodes.filter((node) => node.type !== "group").map((node) => node.id),
					)
				: new Set<string>(),
		[reviewMode, activeSegments, reviewSegmentIds, nodes],
	);

	// ── Simple UI state (local) ──────────────────────────────
	const [conceptDialogOpen, setConceptDialogOpen] = useAtom(conceptDialogOpenAtom);
	const [linkDialogOpen, setLinkDialogOpen] = useAtom(linkDialogOpenAtom);
	const [searchOpen, setSearchOpen] = useAtom(searchOpenAtom);
	const [shortcutsOpen, setShortcutsOpen] = useState(false);
	const [, setContextMenu] = useAtom(contextMenuAtom);
	const [editNode, setEditNode] = useAtom(editNodeAtom);
	const [materialImages, setMaterialImages] = useAtom(imagesAtom);
	const materialText = useAtomValue(materialTextAtom);
	const setMaterialText = useSetAtom(materialTextAtom);
	const materialDialogOpen = useAtomValue(materialDialogOpenAtom);
	const setMaterialDialogOpen = useSetAtom(materialDialogOpenAtom);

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
			void queryClient.invalidateQueries({
				queryKey: GoalMapRpc.listSegments({ goalMapId }).queryKey,
			});
		},
	});

	// The quick panel batches several drafts; show one success toast after all
	// mutations finish instead of one per segment.
	const saveSegmentsMutation = useRpcMutation(GoalMapRpc.saveSegment(), {
		operation: "save segments",
		showSuccess: false,
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: GoalMapRpc.listSegments({ goalMapId }).queryKey,
			});
		},
	});

	// Renaming from the canvas toolbar keeps the teacher in context instead of
	// sending them through the full Manage Segments dialog.
	const renameConfigMutation = useRpcMutation(GoalMapRpc.renameSegmentConfig(), {
		operation: "rename segment configuration",
		showSuccess: true,
		successMessage: "Nama konfigurasi diperbarui",
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: GoalMapRpc.listSegmentConfigs({ goalMapId }).queryKey,
			});
			setConfigForm(null);
		},
	});
	const createConfigMutation = useRpcMutation(GoalMapRpc.createSegmentConfig(), {
		operation: "create segment configuration",
		showSuccess: true,
		successMessage: "Konfigurasi dibuat",
		onSuccess: ({ id }) => {
			void queryClient.invalidateQueries({
				queryKey: GoalMapRpc.listSegmentConfigs({ goalMapId }).queryKey,
			});
			setActiveConfigId(id);
			setConfigForm(null);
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

	const connectorEndpoints = useMemo(
		() => buildConnectorEndpoints(stableNodes, stableEdges),
		[stableNodes, stableEdges],
	);
	// Direct ownership only: a concept a child segment owns is inherited by
	// its ancestors, so conflict checks must point at the segment the teacher
	// actually placed it in.
	const segmentOwnerByNodeId = useMemo(() => {
		const owners = new Map<string, MapSegmentOutput>();
		for (const segment of activeSegments) {
			if (segmentDraft?.id && segment.id === segmentDraft.id) continue;
			for (const nodeId of directNodeIdsOf(activeSegments, segment.id)) {
				owners.set(nodeId, segment);
			}
		}
		return owners;
	}, [activeSegments, segmentDraft?.id]);
	// Concepts that reach the edited segment only through its children. They
	// already belong to the segment, so the draft lists them read-only instead
	// of claiming them a second time.
	const draftInherited = useMemo(() => {
		if (!segmentDraft?.id) return [];
		const descendants = descendantSegmentIds(activeSegments, segmentDraft.id);
		if (descendants.size === 0) return [];
		const ownerNameByNodeId = new Map<string, string>();
		for (const segment of activeSegments) {
			if (!descendants.has(segment.id)) continue;
			for (const nodeId of directNodeIdsOf(activeSegments, segment.id)) {
				ownerNameByNodeId.set(nodeId, segment.name);
			}
		}
		return [...inheritedNodeIdsOf(activeSegments, segmentDraft.id)].map((nodeId) => ({
			nodeId,
			sourceName: ownerNameByNodeId.get(nodeId) ?? "",
		}));
	}, [activeSegments, segmentDraft?.id]);
	const draftHasChildren = useMemo(
		() =>
			segmentDraft?.id
				? (buildSegmentChildren(activeSegments).get(segmentDraft.id)?.length ?? 0) > 0
				: false,
		[activeSegments, segmentDraft?.id],
	);
	const autoDraftLinkIds = useMemo(
		() => computeAutoLinkIds(segmentDraft?.conceptIds ?? [], connectorEndpoints),
		[segmentDraft?.conceptIds, connectorEndpoints],
	);
	const draftLinkIds = useMemo(
		() => resolveLinkIds(autoDraftLinkIds, segmentDraft?.linkOverrides ?? {}),
		[autoDraftLinkIds, segmentDraft?.linkOverrides],
	);
	const draftNodeIds = useMemo(
		() => [...(segmentDraft?.conceptIds ?? []), ...draftLinkIds],
		[segmentDraft?.conceptIds, draftLinkIds],
	);
	// Resolved frame box per segment. Any segment keeps its stored
	// (dragged/resized) box; without one, a container wraps its children's
	// frames plus its own concepts and a leaf wraps its own concepts.
	const segmentBoundsById = useMemo(() => {
		const rfNodes = getNodes();
		const storedBounds = { ...frameBounds, ...rotatedResizeOverrides };
		return resolveSegmentFrameBounds(activeSegments, stableNodes, storedBounds, (nodeId) => {
			const node = rfNodes.find((candidate) => candidate.id === nodeId);
			if (!node?.measured) return undefined;
			return {
				w: node.measured.width ?? 150,
				h: node.measured.height ?? 60,
			};
		});
	}, [activeSegments, frameBounds, rotatedResizeOverrides, stableNodes, getNodes]);
	const draftFrameBounds = useMemo(() => {
		if (!segmentDraft) return null;
		const ownBounds =
			segmentDraft.manualFrame ??
			(draftNodeIds.length > 0
				? frameBoundsForNodes(draftNodeIds, getNodes(), 28, 28)
				: null);
		// A draft whose segment already has children wraps their frames too
		// until the teacher drags or resizes it; an explicit box always wins.
		if (!segmentDraft.manualFrame && segmentDraft.id) {
			const childBoxes = (buildSegmentChildren(activeSegments).get(segmentDraft.id) ?? [])
				.map((child) => segmentBoundsById.get(child.id))
				.filter((box): box is FrameBounds => box != null);
			if (childBoxes.length > 0) {
				return padFrameBounds(
					unionFrameBounds(ownBounds ? [...childBoxes, ownBounds] : childBoxes),
				);
			}
		}
		return ownBounds;
	}, [segmentDraft, draftNodeIds, segmentBoundsById, activeSegments, getNodes]);
	const draftSelectedNodeIds = useMemo(
		() => new Set([...draftNodeIds, ...draftInherited.map((item) => item.nodeId)]),
		[draftNodeIds, draftInherited],
	);
	const segmentNodeLabel = useCallback(
		(nodeId: string) => {
			const node = stableNodes.find((candidate) => candidate.id === nodeId);
			const label = (node?.data as { label?: unknown } | undefined)?.label;
			return typeof label === "string" && label.trim() ? label : nodeId;
		},
		[stableNodes],
	);

	useEffect(() => {
		// A draft belongs to the configuration on screen. Switching configuration
		// discards unsaved drafts instead of silently moving them to another design.
		setSegmentDraft(null);
		setPendingSegments([]);
		setSegmentConflict(null);
	}, [activeConfig?.id]);

	// Segment frames persist their dragged/resized bounds to the segment
	// record when the gesture ends (see onNodesChange frame handling below).
	const saveFrameMutation = useRpcMutation(GoalMapRpc.saveSegment(), {
		operation: "save segment frame",
		showSuccess: false,
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: GoalMapRpc.listSegments({ goalMapId }).queryKey,
			});
		},
	});

	// Deleting a frame's trash button removes the whole segment (soft delete),
	// same as the Segment dialog.
	const deleteFrameMutation = useRpcMutation(GoalMapRpc.deleteSegment(), {
		operation: "delete segment",
		showSuccess: true,
		successMessage: "Segment deleted",
		onSuccess: () => {
			// Deleting is final: the server has no undelete endpoint, so older
			// snapshots that still contain the segment can no longer be applied.
			forgetSegmentHistory();
			void queryClient.invalidateQueries({
				queryKey: GoalMapRpc.listSegments({ goalMapId }).queryKey,
			});
		},
	});

	// Undo can remove a segment that a replayed snapshot did not contain (undo
	// of a create). That delete is silent; the toast would describe an action
	// the teacher never took.
	const undoDeleteSegmentMutation = useRpcMutation(GoalMapRpc.deleteSegment(), {
		operation: "delete segment",
		showSuccess: false,
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: GoalMapRpc.listSegments({ goalMapId }).queryKey,
			});
		},
	});

	const applySegmentSnapshot = useCallback(
		async (target: MapSegmentOutput[], direction: "undo" | "redo") => {
			if (historyBusyRef.current) return;
			historyBusyRef.current = true;
			try {
				// Read the server state right before diffing: a frame drag only
				// invalidates the list query, so cached segments may still hold the
				// box the teacher just moved. The fresh list is also what the
				// opposite stack needs to replay this step later.
				const latest =
					unwrap(await queryClient.fetchQuery(GoalMapRpc.listSegments({ goalMapId }))) ??
					[];
				const plan = planSegmentRestore(latest, target);
				// Removing a segment soft-deletes it and the server cannot revive
				// that row, so an undone creation has no redo step.
				const replayable = plan.removeIds.length === 0;
				if (replayable) {
					if (direction === "undo") {
						segmentFutureRef.current = [...segmentFutureRef.current, latest];
					} else {
						segmentPastRef.current = [...segmentPastRef.current, latest];
					}
				}
				for (const id of plan.removeIds) {
					await undoDeleteSegmentMutation.mutateAsync({ id });
				}
				for (const update of plan.updates) {
					await saveSegmentsMutation.mutateAsync({ goalMapId, ...update });
				}
				return replayable;
			} catch {
				// useRpcMutation already surfaced the error.
				return false;
			} finally {
				historyBusyRef.current = false;
			}
		},
		[goalMapId, queryClient, saveSegmentsMutation, undoDeleteSegmentMutation],
	);
	// The mutation result object changes every render, so frame nodes read it
	// through a ref instead of rebuilding whenever mutation state updates.
	const deleteFrameMutationRef = useRef(deleteFrameMutation);
	deleteFrameMutationRef.current = deleteFrameMutation;

	const persistFrameBounds = useCallback(
		(segmentId: string, bounds: { x: number; y: number; w: number; h: number }) => {
			const segment = segments?.find((s) => s.id === segmentId);
			if (!segment || segment.locked) return;
			saveFrameMutation.mutate({
				goalMapId,
				id: segment.id,
				name: segment.name,
				configId: segment.configId,
				orderIndex: segment.orderIndex,
				color: segment.color ?? undefined,
				nodeIds: directNodeIdsOf(segments ?? [], segment.id),
				frameBounds: bounds,
			});
		},
		[segments, goalMapId, saveFrameMutation],
	);

	// Locking a segment stops its frame from being dragged or resized in the
	// editor, so accidental pointer drags cannot move a carefully placed box.
	const toggleSegmentLock = useCallback(
		(segment: MapSegmentOutput) => {
			const nextLocked = !segment.locked;
			recordSegmentAction();
			saveFrameMutation.mutate({
				goalMapId,
				id: segment.id,
				name: segment.name,
				configId: segment.configId,
				orderIndex: segment.orderIndex,
				color: segment.color ?? undefined,
				nodeIds: directNodeIdsOf(segments ?? [], segment.id),
				locked: nextLocked,
			});
			toast.success(nextLocked ? "Segmen dikunci" : "Kunci segmen dibuka");
		},
		[segments, goalMapId, saveFrameMutation, recordSegmentAction],
	);

	// Pen-drawn outlines carry draggable vertices. Edits update a live override
	// while dragging, then refit the frame box and persist on commit.
	const changeFramePolygon = useCallback((segmentId: string, points: FramePoint[]) => {
		setPolygonOverrides((prev) => ({ ...prev, [segmentId]: points }));
	}, []);

	const revertFramePolygon = useCallback((segmentId: string) => {
		setPolygonOverrides((prev) => {
			if (!(segmentId in prev)) return prev;
			const next = { ...prev };
			delete next[segmentId];
			return next;
		});
	}, []);

	const commitFramePolygon = useCallback(
		(segmentId: string, points: readonly FramePoint[], bounds: FrameBounds) => {
			const next = toFramePolygon(
				points.map((point) => framePointToFlow(point, bounds)),
				PEN_FRAME_PADDING,
			);
			if (!next) {
				toast.error("Bentuk segmen butuh minimal 3 titik yang tidak segaris");
				revertFramePolygon(segmentId);
				return;
			}
			const segment = segments?.find((candidate) => candidate.id === segmentId);
			if (!segment) {
				revertFramePolygon(segmentId);
				return;
			}
			const nextBounds: FrameBounds = {
				x: next.x,
				y: next.y,
				w: next.width,
				h: next.height,
			};
			recordSegmentAction();
			setPolygonOverrides((prev) => ({ ...prev, [segmentId]: next.points }));
			setFrameBounds((prev) => ({ ...prev, [segmentId]: nextBounds }));
			saveFrameMutation.mutate({
				goalMapId,
				id: segment.id,
				name: segment.name,
				configId: segment.configId,
				orderIndex: segment.orderIndex,
				color: segment.color ?? undefined,
				nodeIds: directNodeIdsOf(segments ?? [], segment.id),
				frameBounds: nextBounds,
				framePolygon: next.points,
			});
		},
		[goalMapId, revertFramePolygon, saveFrameMutation, segments, recordSegmentAction],
	);

	const changeFrameBounds = useCallback((segmentId: string, bounds: FrameBounds) => {
		setRotatedResizeOverrides((prev) => ({ ...prev, [segmentId]: bounds }));
	}, []);

	const commitFrameBounds = useCallback(
		(segmentId: string, bounds: FrameBounds) => {
			const segment = segments?.find((candidate) => candidate.id === segmentId);
			if (!segment) {
				setRotatedResizeOverrides((prev) => {
					const next = { ...prev };
					delete next[segmentId];
					return next;
				});
				return;
			}
			recordSegmentAction();
			setFrameBounds((prev) => ({ ...prev, [segmentId]: bounds }));
			saveFrameMutation.mutate({
				goalMapId,
				id: segment.id,
				name: segment.name,
				configId: segment.configId,
				orderIndex: segment.orderIndex,
				color: segment.color ?? undefined,
				nodeIds: directNodeIdsOf(segments ?? [], segment.id),
				frameBounds: bounds,
			});
		},
		[goalMapId, saveFrameMutation, segments, recordSegmentAction],
	);

	const changeFrameRotation = useCallback((segmentId: string, rotation: number) => {
		setRotationOverrides((prev) => ({ ...prev, [segmentId]: rotation }));
	}, []);

	const commitFrameRotation = useCallback(
		(segmentId: string, rotation: number) => {
			const segment = segments?.find((candidate) => candidate.id === segmentId);
			if (!segment) {
				setRotationOverrides((prev) => {
					const next = { ...prev };
					delete next[segmentId];
					return next;
				});
				return;
			}
			recordSegmentAction();
			setRotationOverrides((prev) => ({ ...prev, [segmentId]: rotation }));
			saveFrameMutation.mutate({
				goalMapId,
				id: segment.id,
				name: segment.name,
				configId: segment.configId,
				orderIndex: segment.orderIndex,
				color: segment.color ?? undefined,
				nodeIds: directNodeIdsOf(segments ?? [], segment.id),
				rotation,
			});
		},
		[goalMapId, saveFrameMutation, segments, recordSegmentAction],
	);

	const changeDraftPolygon = useCallback((points: FramePoint[]) => {
		setSegmentDraft((prev) => (prev ? { ...prev, polygon: points } : prev));
	}, []);

	const commitDraftPolygon = useCallback(
		(points: readonly FramePoint[], bounds: FrameBounds) => {
			const next = toFramePolygon(
				points.map((point) => framePointToFlow(point, bounds)),
				PEN_FRAME_PADDING,
			);
			if (!next) {
				toast.error("Bentuk segmen butuh minimal 3 titik yang tidak segaris");
				setSegmentDraft((prev) => {
					if (!prev) return prev;
					const stored =
						prev.id != null
							? (segments?.find((segment) => segment.id === prev.id)?.framePolygon ??
								null)
							: null;
					return { ...prev, polygon: stored };
				});
				return;
			}
			const nextBounds: FrameBounds = {
				x: next.x,
				y: next.y,
				w: next.width,
				h: next.height,
			};
			setSegmentDraft((prev) =>
				prev ? { ...prev, manualFrame: nextBounds, polygon: next.points } : prev,
			);
		},
		[segments],
	);

	// Editing a locked segment keeps its draft frame fixed too: the lock must
	// hold while the teacher adjusts the name/color/concepts, not just on canvas.
	const editingLocked = useMemo(
		() =>
			Boolean(
				segmentDraft?.id &&
				activeSegments.some((segment) => segment.id === segmentDraft.id && segment.locked),
			),
		[segmentDraft?.id, activeSegments],
	);

	// ── Graph change handlers ─────────────────────────────────
	// React Flow reports the node under the pointer; selected nodes alone cannot
	// tell a frame drag from a concept drag.
	const handleNodeDragStart = useCallback<OnNodeDrag>((_event, node) => {
		dragSourceRef.current = node.type === "segmentFrame" ? "frame" : "node";
	}, []);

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
			const isDraftFrameChange = (
				c: import("@xyflow/react").NodeChange<Node>,
			): c is import("@xyflow/react").NodeChange<Node> & { id: string } =>
				"id" in c && c.id === "segment-draft";
			// Plain boolean, not a type guard: narrowing here would leave only the
			// "add" variant and make the `type === "position"` check look invalid.
			const isFrameNode = (c: import("@xyflow/react").NodeChange<Node>) =>
				"id" in c &&
				typeof c.id === "string" &&
				(c.id.startsWith("segment-frame-") || c.id === "segment-draft");
			const dragSource = dragSourceRef.current;
			const dragEnded = changes.some((c) => c.type === "position" && c.dragging === false);
			const draftFrameChanges = editingLocked
				? []
				: changes.filter((c) => c.type !== "select" && isDraftFrameChange(c));

			// The draft frame is local until Simpan. Drag/resize updates its bounds;
			// initial measurement changes are ignored so auto-fit stays live.
			if (draftFrameChanges.length > 0) {
				setSegmentDraft((prev) => {
					if (!prev) return prev;
					const frameNode = getNodes().find((node) => node.id === "segment-draft");
					const width =
						typeof frameNode?.style?.width === "number"
							? frameNode.style.width
							: Number.parseFloat(String(frameNode?.style?.width ?? "")) ||
								frameNode?.measured?.width ||
								200;
					const height =
						typeof frameNode?.style?.height === "number"
							? frameNode.style.height
							: Number.parseFloat(String(frameNode?.style?.height ?? "")) ||
								frameNode?.measured?.height ||
								140;
					const current = prev.manualFrame ?? {
						x: frameNode?.position.x ?? 0,
						y: frameNode?.position.y ?? 0,
						w: width,
						h: height,
					};
					let next = current;
					let changed = false;
					for (const change of draftFrameChanges) {
						if (
							change.type === "position" &&
							change.position &&
							change.dragging !== undefined
						) {
							next = { ...next, x: change.position.x, y: change.position.y };
							changed = true;
						} else if (
							change.type === "dimensions" &&
							change.dimensions &&
							change.resizing !== undefined
						) {
							next = {
								...next,
								w: change.dimensions.width ?? next.w,
								h: change.dimensions.height ?? next.h,
							};
							changed = true;
						}
					}
					return changed ? { ...prev, manualFrame: next } : prev;
				});
			}

			const frameChanges = changes.filter(
				(c): c is import("@xyflow/react").NodeChange<Node> & { id: string } => {
					if (c.type === "select" || !isFrameChange(c)) return false;
					// A concept drag also emits position changes for every selected
					// frame; those must not move the segment box.
					if (dragSource === "node" && c.type === "position") return false;
					const segmentId = c.id.slice("segment-frame-".length);
					return !activeSegments.some(
						(segment) => segment.locked && segment.id === segmentId,
					);
				},
			);

			// Frame moves/resizes update local bounds state (not the machine);
			// they persist to the segment when the gesture ends. The snapshot is
			// taken here, before that write, so undo restores the previous box.
			if (frameChanges.length > 0) {
				const gestureEnded = frameChanges.some(
					(change) =>
						(change.type === "position" && change.dragging === false) ||
						(change.type === "dimensions" && change.resizing === false),
				);
				// A plain click on a frame also ends a "gesture"; only record an
				// undo step when the box actually moved.
				const boundsChanged = frameChanges.some((change) => {
					const segmentId = change.id.slice("segment-frame-".length);
					const stored = segments?.find(
						(segment) => segment.id === segmentId,
					)?.frameBounds;
					if (change.type === "position" && change.position) {
						return (
							!stored ||
							Math.abs(stored.x - change.position.x) > 0.5 ||
							Math.abs(stored.y - change.position.y) > 0.5
						);
					}
					if (change.type === "dimensions" && change.dimensions) {
						return (
							!stored ||
							Math.abs(stored.w - (change.dimensions.width ?? stored.w)) > 0.5 ||
							Math.abs(stored.h - (change.dimensions.height ?? stored.h)) > 0.5
						);
					}
					return false;
				});
				if (gestureEnded && boundsChanged) recordSegmentAction();
				setFrameBounds((prev) => {
					const next = { ...prev };
					let persistedId: string | null = null;
					for (const change of frameChanges) {
						const segmentId = change.id.slice("segment-frame-".length);
						// Start from the box currently on screen so dragging or
						// resizing an auto-fit frame does not jump to the fallback
						// size before a stored box exists.
						const rfNode = getNodes().find((node) => node.id === change.id);
						const current = next[segmentId] ?? {
							x: rfNode?.position.x ?? 0,
							y: rfNode?.position.y ?? 0,
							w: cssPixels(rfNode?.style?.width) || rfNode?.measured?.width || 200,
							h: cssPixels(rfNode?.style?.height) || rfNode?.measured?.height || 140,
						};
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

			const other = changes.filter(
				(c) =>
					c.type !== "select" &&
					!isFrameNode(c) &&
					!(dragSource === "frame" && c.type === "position"),
			);
			if (dragEnded) dragSourceRef.current = null;
			if (other.length === 0) return;
			const next = applyNodeChanges(other, stableNodes);
			send({ type: "SET_NODES", nodes: next });
		},
		[
			stableNodes,
			send,
			persistFrameBounds,
			getNodes,
			activeSegments,
			editingLocked,
			recordSegmentAction,
			segments,
		],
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
	const handleZoomReset = useCallback(() => void zoomTo(1, { duration: 200 }), [zoomTo]);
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
		// While a quick-panel draft is open, Delete must not remove map nodes;
		// the panel chips are the safe way to remove a concept from the draft.
		if (segmentDraft) return;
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
	}, [stableNodes, stableEdges, selectedIdSet, send, segmentDraft]);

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
	// Live outlines while a vertex is being dragged; cleared once the server
	// returns the same polygon so saved data becomes the source of truth again.
	const [polygonOverrides, setPolygonOverrides] = useState<Record<string, FramePoint[]>>({});
	const polygonOverridesRef = useRef(polygonOverrides);
	polygonOverridesRef.current = polygonOverrides;
	// Live rotation while the handle is dragged; cleared once the server
	// returns the same angle so saved data becomes the source of truth again.
	const [rotationOverrides, setRotationOverrides] = useState<Record<string, number>>({});
	const rotationOverridesRef = useRef(rotationOverrides);
	rotationOverridesRef.current = rotationOverrides;
	// Live box while a rotated frame is resized from its own overlay handles;
	// cleared once the saved bounds match so stored data wins again.
	const [rotatedResizeOverrides, setRotatedResizeOverrides] = useState<
		Record<string, FrameBounds>
	>({});
	const rotatedResizeOverridesRef = useRef(rotatedResizeOverrides);
	rotatedResizeOverridesRef.current = rotatedResizeOverrides;

	useEffect(() => {
		if (!segments) return;
		setRotatedResizeOverrides((prev) => {
			let changed = false;
			const next: Record<string, FrameBounds> = {};
			for (const [segmentId, box] of Object.entries(prev)) {
				const segment = segments.find((candidate) => candidate.id === segmentId);
				const stored = segment?.frameBounds;
				if (
					!segment ||
					(stored &&
						Math.abs(stored.x - box.x) < 0.5 &&
						Math.abs(stored.y - box.y) < 0.5 &&
						Math.abs(stored.w - box.w) < 0.5 &&
						Math.abs(stored.h - box.h) < 0.5)
				) {
					changed = true;
					continue;
				}
				next[segmentId] = box;
			}
			return changed ? next : prev;
		});
	}, [segments]);

	useEffect(() => {
		if (!segments) return;
		setRotationOverrides((prev) => {
			let changed = false;
			const next: Record<string, number> = {};
			for (const [segmentId, rotation] of Object.entries(prev)) {
				const segment = segments.find((candidate) => candidate.id === segmentId);
				if (!segment || Math.abs(segment.rotation - rotation) < 0.05) {
					changed = true;
					continue;
				}
				next[segmentId] = rotation;
			}
			return changed ? next : prev;
		});
	}, [segments]);

	useEffect(() => {
		if (!segments) return;
		setPolygonOverrides((prev) => {
			let changed = false;
			const next: Record<string, FramePoint[]> = {};
			for (const [segmentId, points] of Object.entries(prev)) {
				const segment = segments.find((candidate) => candidate.id === segmentId);
				if (!segment || sameFramePolygon(segment.framePolygon, points)) {
					changed = true;
					continue;
				}
				next[segmentId] = points;
			}
			return changed ? next : prev;
		});
	}, [segments]);

	useEffect(() => {
		if (!segments) return;
		// Sync from server: stored bounds win, except while an edited polygon is
		// still waiting to be saved (keep the refitted local box) or when stored
		// bounds are still null.
		setFrameBounds((prev) => {
			const overrides = polygonOverridesRef.current;
			const next: typeof prev = {};
			for (const segment of segments) {
				const override = overrides[segment.id];
				const pendingPolygon =
					override && !sameFramePolygon(segment.framePolygon, override);
				if (pendingPolygon && prev[segment.id]) {
					next[segment.id] = prev[segment.id];
				} else if (segment.frameBounds) {
					next[segment.id] = segment.frameBounds;
				} else if (prev[segment.id]) {
					next[segment.id] = prev[segment.id];
				}
			}
			return next;
		});
	}, [segments]);

	const segmentFrameNodes = useMemo(() => {
		const list = activeSegments;
		if (list.length === 0) return [];
		const layout = list.flatMap((segment) => {
			const bounds = segmentBoundsById.get(segment.id);
			if (!bounds) return [];
			return [
				{
					segment,
					position: { x: bounds.x, y: bounds.y },
					style: { width: bounds.w, height: bounds.h },
				},
			];
		});
		// Overlapping frames (the two models segment the same concepts) would
		// stack their header chips on the same line; push colliding chips up.
		const headerOffsets = assignHeaderOffsets(
			layout.map((l) => ({
				x: l.position.x,
				y: l.position.y,
				width: l.style.width,
				height: l.style.height,
			})),
		);
		return layout.map(({ segment, position, style }, placedIndex) => {
			const childCount = descendantSegmentIds(list, segment.id).size;
			const frameNode = {
				id: `segment-frame-${segment.id}`,
				type: "segmentFrame",
				// Every frame is freely draggable and resizable — containers wrap
				// their children only until the teacher edits the box explicitly.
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
					headerOffset: headerOffsets[placedIndex],
					polygon: polygonOverrides[segment.id] ?? segment.framePolygon ?? undefined,
					rotation: rotationOverrides[segment.id] ?? segment.rotation,
					locked: segment.locked,
					onToggleLock: () => toggleSegmentLock(segment),
					onDelete: () => {
						const segmentName = segment.name || "this segment";
						const suffix =
							childCount > 0
								? ` and its ${childCount} sub-segment${childCount > 1 ? "s" : ""}`
								: "";
						if (
							!window.confirm(
								`Delete segment "${segmentName}"${suffix}? Its nodes stay on the map.`,
							)
						)
							return;
						deleteFrameMutationRef.current.mutate({ id: segment.id });
					},
				},
				draggable: !segment.locked,
				selectable: true,
				deletable: false,
				connectable: false,
			} as Node;
			return frameNode;
		});
	}, [
		activeSegments,
		segmentBoundsById,
		polygonOverrides,
		rotationOverrides,
		selectedIdSet,
		toggleSegmentLock,
	]);

	// Selected frames that can be edited in place: their box, rotation, Pen
	// outline (when present), color, and name. Locked frames and frames hidden
	// behind a draft are skipped.
	const selectedFrameShapes = useMemo(() => {
		if (reviewMode || penMode || segmentDraft) return [];
		return [...selectedIdSet].flatMap((id) => {
			if (!id.startsWith("segment-frame-")) return [];
			const segmentId = id.slice("segment-frame-".length);
			const segment = activeSegments.find((candidate) => candidate.id === segmentId);
			if (!segment || segment.locked) return [];
			const node = segmentFrameNodes.find((candidate) => candidate.id === id);
			if (!node) return [];
			const bounds: FrameBounds = {
				x: node.position.x,
				y: node.position.y,
				w: cssPixels(node.style?.width),
				h: cssPixels(node.style?.height),
			};
			if (bounds.w <= 0 || bounds.h <= 0) return [];
			const polygon = polygonOverrides[segmentId] ?? segment.framePolygon;
			const hasPolygon = Boolean(polygon && polygon.length >= 3);
			return [
				{
					segmentId,
					points: hasPolygon && polygon ? polygon : null,
					hasPolygon,
					bounds,
					rotation: rotationOverrides[segmentId] ?? segment.rotation,
					color: segment.color ?? SEGMENT_COLOR_PALETTE[0],
					label: segment.name,
				},
			];
		});
	}, [
		activeSegments,
		penMode,
		polygonOverrides,
		rotationOverrides,
		reviewMode,
		segmentDraft,
		segmentFrameNodes,
		selectedIdSet,
	]);

	// Pen-drawn frames additionally expose per-vertex handles.
	const selectedPolygonFrames = useMemo(
		() =>
			selectedFrameShapes.flatMap((frame) =>
				frame.hasPolygon && frame.points ? [{ ...frame, points: frame.points }] : [],
			),
		[selectedFrameShapes],
	);

	const draftPolygonFrame = useMemo(() => {
		if (reviewMode || penMode || !segmentDraft || !draftFrameBounds) return null;
		const points = segmentDraft.polygon;
		if (!points || points.length < 3) return null;
		return {
			points,
			bounds: draftFrameBounds,
			color: segmentDraft.color,
			label: segmentDraft.name,
		};
	}, [draftFrameBounds, penMode, reviewMode, segmentDraft]);

	// ── Blueprint-style groups ──────────────────────────────────
	// Selection lives in local state (selectedIdSet) and is injected into the
	// canvas nodes; the machine keeps nodes selection-free for a clean undo
	// history and saved JSON.
	const draftFrameNode = useMemo(() => {
		if (!segmentDraft || !draftFrameBounds) return null;
		return {
			id: "segment-draft",
			type: "segmentFrame",
			zIndex: -1,
			position: { x: draftFrameBounds.x, y: draftFrameBounds.y },
			style: { width: draftFrameBounds.w, height: draftFrameBounds.h },
			width: draftFrameBounds.w,
			height: draftFrameBounds.h,
			measured: { width: draftFrameBounds.w, height: draftFrameBounds.h },
			// The resizer is visible without selecting the frame; selecting it
			// would put the frame above concept/link nodes and swallow their clicks.
			selected: false,
			data: {
				label: segmentDraft.name.trim() || "Segmen baru",
				color: segmentDraft.color,
				locked: editingLocked,
				showResizer: !editingLocked,
				polygon: segmentDraft.polygon ?? undefined,
			},
			draggable: !editingLocked,
			selectable: false,
			deletable: false,
			connectable: false,
		} as Node;
	}, [segmentDraft, draftFrameBounds, editingLocked]);

	const canvasNodes = useMemo(() => {
		// Review mode renders exactly the student's view: segment frames are
		// gone and only the active segment's concepts remain (presentation
		// only — the machine state and saved map are untouched).
		if (reviewMode) {
			return stableNodes.filter((n) => !reviewHiddenIds.has(n.id));
		}
		const editingFrameId = segmentDraft?.id ? `segment-frame-${segmentDraft.id}` : null;
		return [
			...stableNodes.map((n) => {
				if (segmentDraft) {
					const draftSelected = draftSelectedNodeIds.has(n.id);
					return {
						...n,
						// Draft membership is rendered by the node itself (ring, check
						// badge, bold label), not React Flow selection. Keeping it out
						// of React Flow's selection state avoids a controlled
						// select/deselect loop when the draft closes.
						data: draftSelected ? { ...n.data, segmentSelected: true } : n.data,
						selected: false,
						selectable: false,
					};
				}
				return selectedIdSet.has(n.id) ? { ...n, selected: true } : n;
			}),
			...segmentFrameNodes
				.filter((n) => n.id !== editingFrameId)
				.map((n) => {
					const selected = selectedIdSet.has(n.id);
					return segmentDraft
						? { ...n, selected: false, selectable: false }
						: selected
							? { ...n, selected: true }
							: n;
				}),
			...(draftFrameNode ? [draftFrameNode] : []),
		];
	}, [
		stableNodes,
		selectedIdSet,
		segmentFrameNodes,
		reviewMode,
		reviewHiddenIds,
		segmentDraft,
		draftSelectedNodeIds,
		draftFrameNode,
	]);
	const canvasEdges = useMemo(() => {
		if (reviewMode && reviewHiddenIds.size > 0) {
			return stableEdges.filter(
				(e) => !reviewHiddenIds.has(e.source) && !reviewHiddenIds.has(e.target),
			);
		}
		if (segmentDraft) {
			// Draft membership is the only selection that matters while adding a
			// segment, so a connection click only toggles its link. Links chosen
			// for the segment (both their label node and connection lines) render
			// bold so the teacher can see exactly what will be saved.
			const includedLinkIds = new Set(draftLinkIds);
			return stableEdges.map((edge) => {
				const included =
					includedLinkIds.has(edge.source) || includedLinkIds.has(edge.target);
				return {
					...edge,
					selected: false,
					selectable: false,
					style: included
						? { ...edge.style, stroke: "var(--primary)", strokeWidth: 5 }
						: edge.style,
				};
			});
		}
		return stableEdges;
	}, [stableEdges, reviewMode, reviewHiddenIds, segmentDraft, draftLinkIds]);

	// Follow the same behavior as the student editor: fit the viewport to the
	// visible segments whenever Review starts, the selection changes, or the
	// teacher switches to another segmentation configuration.
	useEffect(() => {
		if (!reviewMode) return;
		const timer = setTimeout(() => void fitView({ padding: 0.2, duration: 400 }), 80);
		return () => clearTimeout(timer);
	}, [reviewMode, reviewSegmentIds, activeConfig?.id, fitView]);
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
				// Renaming or recoloring from the frame is undoable like any other
				// segment edit.
				recordSegmentAction();
				// saveSegment overwrites every field, so always send the full record.
				saveSegmentMutation.mutate({
					goalMapId,
					id: segment.id,
					name: nextName,
					configId: segment.configId,
					orderIndex: segment.orderIndex,
					color: typeof data.color === "string" ? data.color : (segment.color ?? null),
					nodeIds: directNodeIdsOf(segments ?? [], segment.id),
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
		[stableNodes, send, segments, saveSegmentMutation, goalMapId, recordSegmentAction],
	);

	const startSegmentDraft = useCallback(
		(parentId: string | null = null) => {
			if (!activeConfig) return;
			const index = activeSegments.length + pendingSegments.length;
			setSegmentDraft({
				id: null,
				name: `Segmen ${index + 1}`,
				color: SEGMENT_COLOR_PALETTE[index % SEGMENT_COLOR_PALETTE.length],
				conceptIds: [],
				linkOverrides: {},
				manualFrame: null,
				polygon: null,
				parentId,
			});
			setSegmentConflict(null);
			setSelectedIdSet(new Set());
			setSegmentPanelOpen(true);
		},
		[activeConfig, activeSegments.length, pendingSegments.length],
	);

	const cancelSegmentDraft = useCallback(() => {
		setSegmentDraft(null);
		setSegmentConflict(null);
	}, []);

	const changeDraftName = useCallback((name: string) => {
		setSegmentDraft((prev) => (prev ? { ...prev, name } : prev));
	}, []);

	const changeDraftColor = useCallback((color: string) => {
		setSegmentDraft((prev) => (prev ? { ...prev, color } : prev));
	}, []);

	const removeDraftConcept = useCallback(
		(nodeId: string) => {
			setSegmentDraft((prev) => {
				if (!prev) return prev;
				const conceptIds = prev.conceptIds.filter((id) => id !== nodeId);
				const selected = new Set(conceptIds);
				// A link only belongs to a segment while both of its concepts do.
				// Drop explicit link choices that lost an endpoint so the saved
				// segment never keeps a connection to a concept it excludes.
				const linkOverrides = { ...prev.linkOverrides };
				for (const [linkId, included] of Object.entries(linkOverrides)) {
					if (!included) continue;
					const endpoints = connectorEndpoints.get(linkId);
					if (endpoints?.some((endpointId) => !selected.has(endpointId))) {
						delete linkOverrides[linkId];
					}
				}
				return { ...prev, conceptIds, linkOverrides, manualFrame: null };
			});
		},
		[connectorEndpoints],
	);

	const toggleDraftConcept = useCallback(
		(nodeId: string) => {
			if (!segmentDraft) return;
			if (segmentDraft.conceptIds.includes(nodeId)) {
				removeDraftConcept(nodeId);
				setSegmentConflict(null);
				return;
			}
			const pendingIndex = pendingSegments.findIndex((item) => item.nodeIds.includes(nodeId));
			if (pendingIndex >= 0) {
				setSegmentConflict({
					nodeId,
					segmentId: "pending",
					segmentName: pendingSegments[pendingIndex].name,
					pendingIndex,
				});
				return;
			}
			const owner = segmentOwnerByNodeId.get(nodeId);
			if (owner) {
				if (segmentDraft.id) {
					const draftId = segmentDraft.id;
					// Owned by a descendant: the concept already reaches this
					// segment through the tree, so picking it again would only
					// steal it from the child.
					if (descendantSegmentIds(activeSegments, draftId).has(owner.id)) {
						toast.info(`Sudah termasuk lewat segmen "${owner.name}"`);
						return;
					}
					// Owned by an ancestor: claiming it keeps the ancestor's
					// membership intact, because the ancestor still reaches it
					// through this segment — no confirmation needed.
					if (!descendantSegmentIds(activeSegments, owner.id).has(draftId)) {
						setSegmentConflict({
							nodeId,
							segmentId: owner.id,
							segmentName: owner.name,
						});
						return;
					}
				} else {
					setSegmentConflict({
						nodeId,
						segmentId: owner.id,
						segmentName: owner.name,
					});
					return;
				}
			}
			setSegmentDraft((prev) =>
				prev
					? {
							...prev,
							conceptIds: [...prev.conceptIds, nodeId],
							manualFrame: null,
						}
					: prev,
			);
			setSegmentConflict(null);
		},
		[segmentDraft, segmentOwnerByNodeId, removeDraftConcept, pendingSegments, activeSegments],
	);

	const toggleDraftLink = useCallback(
		(nodeId: string) => {
			if (!segmentDraft) return;
			const endpoints = connectorEndpoints.get(nodeId);
			if (!endpoints || endpoints.length < 2) {
				toast.error("Link ini belum menghubungkan dua konsep");
				return;
			}
			const included = draftLinkIds.has(nodeId);
			if (!included) {
				const selected = new Set(segmentDraft.conceptIds);
				const missing = endpoints.filter((endpointId) => !selected.has(endpointId));
				if (missing.length > 0) {
					toast.error("Pilih kedua konsep link ini dulu");
					return;
				}
			}
			setSegmentDraft((prev) =>
				prev
					? {
							...prev,
							linkOverrides: {
								...prev.linkOverrides,
								[nodeId]: !included,
							},
							manualFrame: null,
						}
					: prev,
			);
		},
		[segmentDraft, connectorEndpoints, draftLinkIds],
	);

	const editDraftComponent = useCallback(
		(nodeId: string) => {
			const node = stableNodes.find((candidate) => candidate.id === nodeId);
			if (!node) return;
			const data = node.data as { label?: unknown; color?: unknown } | undefined;
			const label = typeof data?.label === "string" ? data.label : "";
			if (node.type === "text") {
				setEditNode({
					id: node.id,
					type: "text",
					label,
					color: typeof data?.color === "string" ? data.color : "amber",
				});
				return;
			}
			if (node.type === "connector") {
				setEditNode({ id: node.id, type: "connector", label });
			}
		},
		[stableNodes, setEditNode],
	);

	const removeDraftLink = useCallback((nodeId: string) => {
		setSegmentDraft((prev) =>
			prev
				? {
						...prev,
						linkOverrides: { ...prev.linkOverrides, [nodeId]: false },
						manualFrame: null,
					}
				: prev,
		);
	}, []);

	const resolveSegmentConflict = useCallback(
		(move: boolean) => {
			if (!segmentConflict) return;
			if (move) {
				if (segmentConflict.pendingIndex !== undefined) {
					setPendingSegments((prev) =>
						prev.flatMap((item, index) => {
							if (index !== segmentConflict.pendingIndex) return [item];
							const nodeIds = item.nodeIds.filter(
								(id) => id !== segmentConflict.nodeId,
							);
							return nodeIds.length > 0 ? [{ ...item, nodeIds }] : [];
						}),
					);
				}
				setSegmentDraft((prev) =>
					prev
						? {
								...prev,
								conceptIds: prev.conceptIds.includes(segmentConflict.nodeId)
									? prev.conceptIds
									: [...prev.conceptIds, segmentConflict.nodeId],
								manualFrame: null,
							}
						: prev,
				);
			}
			setSegmentConflict(null);
		},
		[segmentConflict],
	);

	const addPendingSegment = useCallback(() => {
		if (!segmentDraft) return;
		if (!segmentDraft.name.trim()) {
			toast.error("Nama segmen wajib diisi");
			return;
		}
		if (draftNodeIds.length === 0) {
			toast.error("Pilih minimal satu konsep untuk segmen ini");
			return;
		}
		setPendingSegments((prev) => [
			...prev,
			{
				name: segmentDraft.name.trim(),
				color: segmentDraft.color,
				nodeIds: [...draftNodeIds],
				frameBounds: draftFrameBounds,
				polygon: segmentDraft.polygon,
				parentId: segmentDraft.parentId,
			},
		]);
		setSegmentDraft(null);
		setSegmentConflict(null);
	}, [segmentDraft, draftNodeIds, draftFrameBounds]);

	const editSegmentInPanel = useCallback(
		(segment: MapSegmentOutput) => {
			const textIds = new Set(
				stableNodes.filter((node) => node.type === "text").map((node) => node.id),
			);
			// Direct ownership only: concepts a child segment owns are inherited
			// by this one and stay with the child (shown read-only instead of
			// being claimed a second time).
			const directIds = directNodeIdsOf(activeSegments, segment.id);
			const conceptIds = directIds.filter((nodeId) => textIds.has(nodeId));
			const overrides: Record<string, boolean> = {};
			// Preserve exactly which connectors this segment already owns, even
			// when one endpoint is no longer selected or the link is unconnected.
			for (const nodeId of directIds) {
				if (stableNodes.some((node) => node.id === nodeId && node.type === "connector")) {
					overrides[nodeId] = true;
				}
			}
			// Links whose concepts are both in the segment stay selected even
			// when the stored record predates link membership. The teacher sees
			// the same connections on screen and on the segment instead of an
			// empty "Konsep & link" list for an existing frame.
			setSegmentDraft({
				id: segment.id,
				name: segment.name,
				color: segment.color ?? SEGMENT_COLOR_PALETTE[0],
				conceptIds,
				linkOverrides: overrides,
				manualFrame: segment.frameBounds,
				polygon: segment.framePolygon,
				parentId: segment.parentId,
			});
			setSegmentConflict(null);
			setSegmentPanelOpen(true);
		},
		[stableNodes, activeSegments],
	);

	const deleteSegmentFromPanel = useCallback(
		(segment: MapSegmentOutput) => {
			const childCount = descendantSegmentIds(activeSegments, segment.id).size;
			const suffix = childCount > 0 ? ` beserta ${childCount} sub-segmen di dalamnya` : "";
			if (
				!window.confirm(
					`Hapus segmen "${segment.name}"${suffix}? Konsepnya tetap ada di peta.`,
				)
			) {
				return;
			}
			if (segmentDraft?.id === segment.id) cancelSegmentDraft();
			deleteFrameMutation.mutate({ id: segment.id });
		},
		[activeSegments, segmentDraft?.id, cancelSegmentDraft, deleteFrameMutation],
	);

	const focusSegment = useCallback(
		(segment: MapSegmentOutput) => {
			setSelectedIdSet(new Set([`segment-frame-${segment.id}`, ...segment.nodeIds]));
			const targets =
				segment.nodeIds.length > 0 ? segment.nodeIds : [`segment-frame-${segment.id}`];
			void fitView({
				nodes: targets.map((id) => ({ id })),
				padding: 0.2,
				duration: 300,
			});
		},
		[fitView],
	);

	const reorderSegment = useCallback(
		async (segment: MapSegmentOutput, direction: "up" | "down") => {
			// Order is per level: swapping a segment with a root would silently
			// reorder a list the tree view no longer shows that way.
			const parentId = segment.parentId ?? null;
			const siblings = activeSegments
				.filter((item) => (item.parentId ?? null) === parentId)
				.sort((a, b) => a.orderIndex - b.orderIndex);
			const index = siblings.findIndex((item) => item.id === segment.id);
			const neighbor = siblings[index + (direction === "up" ? -1 : 1)];
			if (index < 0 || !neighbor) return;

			recordSegmentAction();
			setSavingSegments(true);
			try {
				const results = await Promise.all([
					saveSegmentsMutation.mutateAsync({
						goalMapId,
						id: segment.id,
						name: segment.name,
						configId: segment.configId,
						orderIndex: neighbor.orderIndex,
						color: segment.color ?? undefined,
						parentId,
						nodeIds: directNodeIdsOf(activeSegments, segment.id),
					}),
					saveSegmentsMutation.mutateAsync({
						goalMapId,
						id: neighbor.id,
						name: neighbor.name,
						configId: neighbor.configId,
						orderIndex: segment.orderIndex,
						color: neighbor.color ?? undefined,
						parentId: neighbor.parentId ?? null,
						nodeIds: directNodeIdsOf(activeSegments, neighbor.id),
					}),
				]);
				if (results.some((result) => isError(result))) return;
				toast.success("Urutan segmen diperbarui");
			} catch {
				// useRpcMutation already surfaced the error.
			} finally {
				setSavingSegments(false);
			}
		},
		[activeSegments, goalMapId, saveSegmentsMutation, recordSegmentAction],
	);

	const savePanelSegments = useCallback(async () => {
		if (!activeConfig) {
			toast.error("Konfigurasi segmentasi belum siap");
			return;
		}
		if (segmentDraft && !segmentDraft.name.trim()) {
			toast.error("Nama segmen wajib diisi");
			return;
		}

		const items: Array<{
			id?: string;
			name: string;
			color: string;
			orderIndex: number;
			parentId: string | null;
			nodeIds: string[];
			frameBounds: FrameBounds | null;
			framePolygon: readonly FramePoint[] | null;
		}> = [];

		pendingSegments.forEach((item, index) => {
			items.push({
				name: item.name,
				color: item.color,
				orderIndex: activeSegments.length + index,
				parentId: item.parentId,
				nodeIds: item.nodeIds,
				frameBounds: item.frameBounds,
				framePolygon: item.polygon,
			});
		});

		if (segmentDraft && (draftNodeIds.length > 0 || draftHasChildren)) {
			const existing = segmentDraft.id
				? activeSegments.find((segment) => segment.id === segmentDraft.id)
				: null;
			items.push({
				id: segmentDraft.id ?? undefined,
				name: segmentDraft.name.trim(),
				color: segmentDraft.color,
				orderIndex: existing?.orderIndex ?? activeSegments.length + pendingSegments.length,
				parentId: segmentDraft.parentId,
				nodeIds: [...draftNodeIds],
				frameBounds: draftFrameBounds,
				framePolygon: segmentDraft.polygon,
			});
		}

		if (items.length === 0) {
			toast.error("Pilih minimal satu konsep untuk segmen ini");
			return;
		}

		recordSegmentAction();
		setSavingSegments(true);
		try {
			for (const item of items) {
				const result = await saveSegmentsMutation.mutateAsync({
					goalMapId,
					id: item.id,
					name: item.name,
					configId: activeConfig.id,
					orderIndex: item.orderIndex,
					parentId: item.parentId,
					color: item.color,
					nodeIds: item.nodeIds,
					frameBounds: item.frameBounds,
					framePolygon: item.framePolygon,
				});
				if (isError(result)) return;
			}
			setSegmentDraft(null);
			setPendingSegments([]);
			setSegmentConflict(null);
			toast.success(
				items.length === 1 ? "Segmen disimpan" : `${items.length} segmen disimpan`,
			);
		} catch {
			// useRpcMutation already surfaced the error.
		} finally {
			setSavingSegments(false);
		}
	}, [
		activeConfig,
		segmentDraft,
		draftHasChildren,
		pendingSegments,
		activeSegments,
		draftNodeIds,
		draftFrameBounds,
		goalMapId,
		saveSegmentsMutation,
		recordSegmentAction,
	]);

	const closeSegmentPanel = useCallback(() => {
		if (
			(segmentDraft || pendingSegments.length > 0) &&
			!window.confirm("Tutup panel? Draft segmen yang belum disimpan akan dibuang.")
		) {
			return;
		}
		setSegmentDraft(null);
		setPendingSegments([]);
		setSegmentConflict(null);
		setSegmentPanelOpen(false);
	}, [segmentDraft, pendingSegments.length]);

	const startConfigCreate = useCallback(() => {
		setConfigForm({
			mode: "create",
			name: `Segmentasi ${configs.length + 1}`,
		});
	}, [configs.length]);

	const startConfigRename = useCallback(() => {
		if (!activeConfig) return;
		setConfigForm({ mode: "rename", name: activeConfig.name });
	}, [activeConfig]);

	const submitConfigForm = useCallback(() => {
		if (!configForm) return;
		const name = configForm.name.trim();
		if (!name) {
			toast.error("Nama konfigurasi wajib diisi");
			return;
		}
		if (configForm.mode === "create") {
			createConfigMutation.mutate({ goalMapId, name });
			return;
		}
		if (!activeConfig) return;
		if (name === activeConfig.name) {
			setConfigForm(null);
			return;
		}
		renameConfigMutation.mutate({ goalMapId, id: activeConfig.id, name });
	}, [activeConfig, configForm, createConfigMutation, goalMapId, renameConfigMutation]);

	const segmentConflictView: SegmentConflictView | null = segmentConflict
		? {
				nodeId: segmentConflict.nodeId,
				nodeLabel: segmentNodeLabel(segmentConflict.nodeId),
				segmentName: segmentConflict.segmentName,
			}
		: null;
	const pendingSegmentView: PendingSegmentView[] = pendingSegments.map((item) => ({
		name: item.name,
		color: item.color,
		nodeCount: item.nodeIds.length,
	}));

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

	// A frame drawn point by point with the Pen tool becomes a segment in the
	// active configuration. Membership follows the polygon, not its bounding
	// box, so an irregular outline can hug the concepts the teacher selected.
	const createSegmentFromOutline = useCallback(
		async (drawn: FramePoint[]) => {
			const frame = toFramePolygon(drawn, PEN_FRAME_PADDING);
			if (!frame) {
				toast.error("Gambar frame dengan minimal 3 titik");
				return;
			}
			if (!activeConfig) {
				toast.error("Konfigurasi segmentasi belum siap");
				setPenMode(false);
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

			if (members.length === 0) {
				toast.error("Frame tidak berisi konsep atau link");
				setPenMode(false);
				return;
			}

			setPenMode(false);
			const orderIndex = activeSegments.length + pendingSegments.length;
			const name = `Segmen ${orderIndex + 1}`;
			const color = SEGMENT_COLOR_PALETTE[orderIndex % SEGMENT_COLOR_PALETTE.length];
			try {
				const result = await saveSegmentsMutation.mutateAsync({
					goalMapId,
					name,
					configId: activeConfig.id,
					orderIndex,
					color,
					nodeIds: members.map((node) => node.id),
					frameBounds: {
						x: frame.x,
						y: frame.y,
						w: frame.width,
						h: frame.height,
					},
					framePolygon: frame.points,
				});
				if (isError(result)) return;
				setSegmentPanelOpen(true);
				const moved = members.filter((node) => segmentOwnerByNodeId.has(node.id)).length;
				toast.success(
					`Segmen dibuat dengan ${members.length} node${
						moved > 0 ? ` · ${moved} dipindahkan dari segmen lain` : ""
					}`,
				);
			} catch {
				// useRpcMutation already surfaced the error.
			}
		},
		[
			activeConfig,
			activeSegments.length,
			pendingSegments.length,
			stableNodes,
			getNodes,
			goalMapId,
			saveSegmentsMutation,
			segmentOwnerByNodeId,
		],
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
			// While drafting, canvas clicks edit the draft instead of opening the
			// node context menu. Frames and groups keep their normal drag/resize
			// behavior and never open the text-node menu.
			if (segmentDraft) {
				if (node.type === "text") {
					toggleDraftConcept(node.id);
					return;
				}
				if (node.type === "connector") {
					toggleDraftLink(node.id);
					return;
				}
				if (node.type === "group" || node.type === "segmentFrame") return;
			}
			// Group containers only respond to selection/drag/rename/recolor.
			if (node.type === "group" || node.type === "segmentFrame") return;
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
		[setContextMenu, segmentDraft, toggleDraftConcept, toggleDraftLink],
	);

	const handlePaneClick = useCallback(() => {
		setContextMenu(null);
	}, [setContextMenu]);

	// While drafting, a connection line is part of the same choice as its
	// connector label: clicking either one includes or excludes that link.
	const handleEdgeClick: EdgeMouseHandler = useCallback(
		(_event, edge) => {
			if (!segmentDraft) return;
			const connectorId = [edge.source, edge.target].find((id) =>
				stableNodes.some((node) => node.id === id && node.type === "connector"),
			);
			if (connectorId) toggleDraftLink(connectorId);
		},
		[segmentDraft, stableNodes, toggleDraftLink],
	);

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
	// Undo walks the shared log: a map entry goes to the machine history, a
	// segment entry replays the previous segment snapshot through the RPCs.
	const handleUndo = useCallback(() => {
		if (historyBusyRef.current) return;
		const popped = popUndoAction(editorHistoryRef.current);
		if (!popped) return;
		editorHistoryRef.current = popped.history;
		setEditorHistory(popped.history);
		if (popped.kind === "map") {
			if (snapshot.context.pointer > 0) {
				undoInFlightRef.current = true;
				send({ type: "UNDO" });
			}
			return;
		}
		const target = segmentPastRef.current.at(-1);
		if (!target) return;
		segmentPastRef.current = segmentPastRef.current.slice(0, -1);
		void (async () => {
			const replayable = await applySegmentSnapshot(target, "undo");
			if (!replayable) {
				setEditorHistory((current) => dropRedoTop(current));
			}
		})();
	}, [applySegmentSnapshot, send, snapshot.context.pointer]);

	const handleRedo = useCallback(() => {
		if (historyBusyRef.current) return;
		const popped = popRedoAction(editorHistoryRef.current);
		if (!popped) return;
		editorHistoryRef.current = popped.history;
		setEditorHistory(popped.history);
		if (popped.kind === "map") {
			if (snapshot.context.pointer < snapshot.context.history.length - 1) {
				skipMapHistoryRef.current = true;
				send({ type: "REDO" });
			}
			return;
		}
		const target = segmentFutureRef.current.at(-1);
		if (!target) return;
		segmentFutureRef.current = segmentFutureRef.current.slice(0, -1);
		void applySegmentSnapshot(target, "redo");
	}, [applySegmentSnapshot, send, snapshot.context.history.length, snapshot.context.pointer]);

	// React Flow reports the authoritative selection here; mirror it into
	// selectedIdSet so the Frame/Unframe/Delete toolbar state stays correct.
	const handleSelectionChange = useCallback(
		({ nodes }: { nodes: Node[] }) => {
			if (segmentDraft) return;
			// The draft frame is a temporary canvas object. Its React Flow
			// selection can outlive the draft for one frame; never mirror it into
			// selectedIdSet or it would keep re-selecting a node that no longer
			// exists (React Flow's controlled selection loop).
			setSelectedIdSet(
				new Set(nodes.map((node) => node.id).filter((id) => id !== "segment-draft")),
			);
		},
		[segmentDraft],
	);

	const canUndo = canUndoEditor(editorHistory);
	const canRedo = canRedoEditor(editorHistory);

	const handleEscape = useCallback(() => {
		if (reviewMode) {
			exitReview();
			return;
		}
		if (segmentDraft) {
			cancelSegmentDraft();
			return;
		}
		setContextMenu(null);
	}, [reviewMode, exitReview, segmentDraft, cancelSegmentDraft, setContextMenu]);

	const handleSaveShortcut = useCallback(() => {
		if (saving) return;
		if (isNewMap || !saveMeta.name.trim()) {
			setSaveOpen(true);
			return;
		}
		doSave({ topicId: saveMeta.topicId, name: saveMeta.name.trim() });
	}, [saving, isNewMap, saveMeta.name, saveMeta.topicId, setSaveOpen, doSave]);

	const handleToggleReview = useCallback(() => {
		if (reviewMode) {
			exitReview();
			return;
		}
		if (!reviewReady) return;
		startReview();
	}, [reviewMode, reviewReady, startReview, exitReview]);

	const handleTogglePen = useCallback(() => {
		if (reviewMode) return;
		if (penMode) {
			toast.info("Gunakan OK atau Cancel pada frame untuk menyelesaikan.");
			return;
		}
		setPenMode(true);
	}, [penMode, reviewMode]);

	const hotkeys = useAppHotkeys();

	useHotkey(hotkeys["concept.add"], () => setConceptDialogOpen(true), {
		enabled: !reviewMode,
	});
	useHotkey(hotkeys["link.add"], () => setLinkDialogOpen(true), {
		enabled: !reviewMode,
	});
	useHotkey(hotkeys["material.add"], () => setMaterialDialogOpen(true), {
		enabled: !reviewMode,
	});
	useHotkey(hotkeys["node.search"], () => setSearchOpen(true), {
		enabled: !reviewMode,
	});
	useHotkey(hotkeys["map.save"], handleSaveShortcut, {
		enabled: !reviewMode && !saving,
	});
	useHotkey(hotkeys["edit.undo"], handleUndo, {
		enabled: !reviewMode && canUndo,
		ignoreInputs: true,
	});
	useHotkey(hotkeys["edit.redo"], handleRedo, {
		enabled: !reviewMode && canRedo,
		ignoreInputs: true,
	});
	useHotkey(hotkeys["selection.delete"], handleDeleteSelected, {
		enabled: !reviewMode,
		ignoreInputs: true,
	});
	useHotkey(hotkeys["selection.frame"], createGroupFromSelection, {
		enabled: !reviewMode && groupSelection.concepts >= 1,
	});
	useHotkey(hotkeys["selection.ungroup"], ungroupSelected, {
		enabled: !reviewMode && groupSelection.hasGroup,
	});
	useHotkey(hotkeys["tool.pen"], handleTogglePen, {
		enabled: !reviewMode && !penMode,
	});
	useHotkey(hotkeys["view.zoomIn"], handleZoomIn);
	useHotkey(hotkeys["view.zoomOut"], handleZoomOut);
	useHotkey(hotkeys["view.zoomReset"], handleZoomReset);
	useHotkey(hotkeys["view.fit"], handleFit);
	useHotkey(hotkeys["review.toggle"], handleToggleReview, {
		enabled: reviewMode || reviewReady,
	});
	useHotkey(hotkeys["shortcuts.show"], () => setShortcutsOpen(true));
	useHotkey("Escape", handleEscape);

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

	return (
		<div className="h-full relative">
			<GoalMapHotkeyHints />
			<EditorOverlayHotkeys open={conceptDialogOpen}>
				<AddConceptDialog
					open={conceptDialogOpen}
					defaultColor={DEFAULT_COLOR}
					onCancel={() => setConceptDialogOpen(false)}
					onConfirm={handleAddConcept}
				/>
			</EditorOverlayHotkeys>
			<EditorOverlayHotkeys open={linkDialogOpen}>
				<AddLinkDialog
					open={linkDialogOpen}
					onCancel={() => setLinkDialogOpen(false)}
					onConfirm={handleAddLink}
				/>
			</EditorOverlayHotkeys>
			<EditorOverlayHotkeys open={editNode?.type === "text"}>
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
			</EditorOverlayHotkeys>
			<EditorOverlayHotkeys open={editNode?.type === "connector"}>
				<AddLinkDialog
					open={editNode?.type === "connector"}
					editMode
					initialLabel={editNode?.type === "connector" ? editNode.label : ""}
					onCancel={() => setEditNode(null)}
					onConfirm={(data) => handleEditNodeConfirm(data)}
				/>
			</EditorOverlayHotkeys>
			{materialDialogOpen && (
				<EditorOverlayHotkeys>
					<Suspense fallback={null}>
						<MaterialDialog
							key={`${materialText.slice(0, 50)}-${materialImages.length}`}
							goalMapId={goalMapId}
							isNewMap={isNewMap}
							materialText={materialText}
							materialImages={materialImages}
						/>
					</Suspense>
				</EditorOverlayHotkeys>
			)}
			<EditorOverlayHotkeys open={saveOpen}>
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
			</EditorOverlayHotkeys>
			<EditorOverlayHotkeys open={saveAsOpen}>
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
			</EditorOverlayHotkeys>

			{!isNewMap && (
				<EditorOverlayHotkeys open={segmentsOpen}>
					<SegmentManagerDialog
						isOpen={segmentsOpen}
						onOpenChange={setSegmentsOpen}
						goalMapId={goalMapId}
						nodes={nodes}
					/>
				</EditorOverlayHotkeys>
			)}

			<EditorShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />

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
					onNodeDragStart={handleNodeDragStart}
					onEdgeClick={handleEdgeClick}
					onPaneClick={handlePaneClick}
					onUpdateNodeData={handleUpdateNodeData}
					onSelectionChange={handleSelectionChange}
					readOnly={reviewMode}
				>
					<EditorOverlayHotkeys open={searchOpen}>
						<SearchNodesPanel
							open={searchOpen}
							nodes={stableNodes}
							onClose={() => setSearchOpen(false)}
							onSelectNode={selectNode}
						/>
						<EditorOverlayEscapeHotkey
							enabled={searchOpen}
							onEscape={() => setSearchOpen(false)}
						/>
					</EditorOverlayHotkeys>
				</ConceptMapCanvas>

				{penMode && !reviewMode && (
					<EditorOverlayHotkeys>
						<PenFrameOverlay
							onComplete={createSegmentFromOutline}
							onCancel={() => setPenMode(false)}
						/>
					</EditorOverlayHotkeys>
				)}

				{!reviewMode &&
					selectedPolygonFrames.map((frame) => (
						<SegmentPolygonEditor
							key={`polygon-${frame.segmentId}`}
							points={frame.points}
							bounds={frame.bounds}
							rotation={frame.rotation}
							color={frame.color}
							label={frame.label}
							onChange={(next) => changeFramePolygon(frame.segmentId, next)}
							onCommit={(next) =>
								commitFramePolygon(frame.segmentId, next, frame.bounds)
							}
						/>
					))}

				{!reviewMode &&
					selectedFrameShapes
						.filter((frame) => frame.rotation !== 0)
						.map((frame) => (
							<SegmentFrameResizer
								key={`resize-${frame.segmentId}`}
								bounds={frame.bounds}
								rotation={frame.rotation}
								color={frame.color}
								label={frame.label}
								onChange={(next) => changeFrameBounds(frame.segmentId, next)}
								onCommit={(next) => commitFrameBounds(frame.segmentId, next)}
							/>
						))}

				{!reviewMode &&
					selectedFrameShapes.map((frame) => (
						<SegmentRotateHandle
							key={`rotate-${frame.segmentId}`}
							bounds={frame.bounds}
							rotation={frame.rotation}
							color={frame.color}
							label={frame.label}
							onChange={(next) => changeFrameRotation(frame.segmentId, next)}
							onCommit={(next) => commitFrameRotation(frame.segmentId, next)}
						/>
					))}

				{draftPolygonFrame && (
					<SegmentPolygonEditor
						key={`draft-polygon-${segmentDraft?.id ?? "new"}`}
						points={draftPolygonFrame.points}
						bounds={draftPolygonFrame.bounds}
						color={draftPolygonFrame.color}
						label={draftPolygonFrame.label}
						onChange={changeDraftPolygon}
						onCommit={(next) => commitDraftPolygon(next, draftPolygonFrame.bounds)}
					/>
				)}

				{!reviewMode && configs.length > 0 && (
					<div className="absolute top-3 left-4 z-20 flex items-center gap-2 rounded-lg border bg-white/90 px-2 py-1 shadow-sm backdrop-blur-sm">
						<span className="text-muted-foreground text-xs font-medium">
							Konfigurasi
						</span>
						{configForm ? (
							<div className="flex items-center gap-1">
								<Input
									ref={(element) => {
										element?.focus();
									}}
									aria-label="Nama konfigurasi"
									value={configForm.name}
									onChange={(event) =>
										setConfigForm({ ...configForm, name: event.target.value })
									}
									onKeyDown={(event) => {
										if (event.key === "Enter") submitConfigForm();
										if (event.key === "Escape") setConfigForm(null);
									}}
									className="h-7 w-44 text-xs sm:w-52"
								/>
								<Button
									size="icon"
									variant="ghost"
									className="size-7"
									aria-label="Simpan nama konfigurasi"
									title="Simpan nama konfigurasi"
									disabled={
										createConfigMutation.isPending ||
										renameConfigMutation.isPending
									}
									onClick={submitConfigForm}
								>
									<Check className="size-3.5" />
								</Button>
								<Button
									size="icon"
									variant="ghost"
									className="size-7"
									aria-label="Batal ganti nama konfigurasi"
									title="Batal"
									onClick={() => setConfigForm(null)}
								>
									<X className="size-3.5" />
								</Button>
							</div>
						) : (
							<>
								<Select
									value={activeConfig?.id ?? ""}
									onValueChange={setActiveConfigId}
								>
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
								<Button
									size="icon"
									variant="ghost"
									className="size-7"
									aria-label="Konfigurasi baru"
									title="Konfigurasi baru"
									onClick={startConfigCreate}
								>
									<Plus className="size-3.5" />
								</Button>
								<Button
									size="icon"
									variant="ghost"
									className="size-7"
									aria-label="Ganti nama konfigurasi"
									title="Ganti nama konfigurasi"
									disabled={!activeConfig}
									onClick={startConfigRename}
								>
									<Pencil className="size-3.5" />
								</Button>
							</>
						)}
					</div>
				)}

				{!reviewMode && !isNewMap && segmentPanelOpen && (
					<SegmentQuickPanel
						activeConfig={activeConfig}
						segments={activeSegments}
						nodes={stableNodes}
						draft={
							segmentDraft
								? {
										id: segmentDraft.id,
										name: segmentDraft.name,
										color: segmentDraft.color,
										conceptIds: segmentDraft.conceptIds,
										linkIds: [...draftLinkIds],
										parentId: segmentDraft.parentId,
										parentName: segmentDraft.parentId
											? (activeSegments.find(
													(segment) =>
														segment.id === segmentDraft.parentId,
												)?.name ?? null)
											: null,
										hasChildren: draftHasChildren,
									}
								: null
						}
						draftInherited={draftInherited}
						pending={pendingSegmentView}
						conflict={segmentConflictView}
						saving={savingSegments}
						onClose={closeSegmentPanel}
						onOpenAdvanced={() => setSegmentsOpen(true)}
						onStartDraft={() => startSegmentDraft(null)}
						onAddChildSegment={(segment) => startSegmentDraft(segment.id)}
						onCancelDraft={cancelSegmentDraft}
						onDraftNameChange={changeDraftName}
						onDraftColorChange={changeDraftColor}
						onRemoveConcept={removeDraftConcept}
						onRemoveLink={removeDraftLink}
						onEditComponent={editDraftComponent}
						onResolveConflict={resolveSegmentConflict}
						onAddPending={addPendingSegment}
						onSave={savePanelSegments}
						onRemovePending={(index) =>
							setPendingSegments((prev) =>
								prev.filter((_, itemIndex) => itemIndex !== index),
							)
						}
						onEditSegment={editSegmentInPanel}
						onToggleLock={toggleSegmentLock}
						onDeleteSegment={deleteSegmentFromPanel}
						onReorderSegment={reorderSegment}
						onFocusSegment={focusSegment}
					/>
				)}

				{!reviewMode && !isNewMap && !segmentPanelOpen && (
					<Button
						variant="outline"
						size="sm"
						className="bg-background/90 absolute top-16 right-3 z-30 shadow-sm backdrop-blur-sm sm:top-3"
						onClick={() => setSegmentPanelOpen(true)}
					>
						<PanelRight className="size-3.5" />
						Segmen
					</Button>
				)}

				{reviewMode ? (
					<SegmentFilterBar
						leading={
							<div className="mr-1 flex items-center gap-2 pl-1">
								<span className="text-muted-foreground text-xs font-medium">
									Konfigurasi
								</span>
								<Select
									value={activeConfig?.id ?? ""}
									onValueChange={setActiveConfigId}
								>
									<SelectTrigger
										className="h-7 w-52 text-xs"
										aria-label="Konfigurasi segmentasi"
										title="Pilih konfigurasi segmentasi"
									>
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
						}
						segments={activeSegments}
						selectedIds={reviewSegmentIds}
						onToggle={toggleReviewSegment}
						onSelectAll={selectAllReviewSegments}
						segmentTitle="Add or remove this segment from the preview"
						onExit={exitReview}
					/>
				) : (
					<EditorToolbar
						onUndo={handleUndo}
						onRedo={handleRedo}
						canUndo={canUndo}
						canRedo={canRedo}
						onZoomIn={handleZoomIn}
						onZoomOut={handleZoomOut}
						onResetZoom={handleZoomReset}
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
						onOpenShortcuts={() => setShortcutsOpen(true)}
						onToggleReview={reviewReady ? handleToggleReview : undefined}
						canCreateGroup={groupSelection.concepts >= 1}
						onCreateGroup={createGroupFromSelection}
						canUngroup={groupSelection.hasGroup}
						onUngroup={ungroupSelected}
						penMode={penMode}
						onTogglePen={handleTogglePen}
					/>
				)}
			</div>
		</div>
	);
}

export function GoalMapEditorWrapper() {
	return (
		<ReactFlowProvider>
			<GoalMapHotkeysProvider>
				<GoalMapEditor />
			</GoalMapHotkeysProvider>
		</ReactFlowProvider>
	);
}
