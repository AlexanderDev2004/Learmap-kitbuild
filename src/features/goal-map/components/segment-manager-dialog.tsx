import { useQueryClient } from "@tanstack/react-query";
import { useAtom } from "jotai";
import { Copy, Loader2, Lock, Pencil, Plus, Sparkles, Trash2, Unlock } from "lucide-react";
import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { SEGMENT_COLOR_PALETTE } from "@/features/goal-map/lib/segment-colors";
import {
	allowedParents,
	descendantSegmentIds,
	directNodeIdsOf,
	flattenSegmentTree,
} from "@/features/goal-map/lib/segment-tree";
import type { Node } from "@/features/learner-map/lib/comparator";
import { useRpcMutation, useRpcQuery } from "@/hooks/use-rpc-query";
import { toast } from "@/lib/error-toast";
import { cn } from "@/lib/utils";
import { GoalMapRpc } from "@/server/rpc/goal-map";

import { activeSegmentConfigIdAtom } from "../lib/atoms";

type FramePoint = { x: number; y: number };

/** Select sentinel: a segment without a parent (root level). */
const ROOT_PARENT_VALUE = "__root__";

interface FrameInfo {
	id: string;
	name: string;
	color: string;
	nodeIds: string[];
	frameBounds: { x: number; y: number; w: number; h: number } | null;
	framePolygon: FramePoint[] | null;
}

function toFramePolygon(value: unknown): FramePoint[] | null {
	if (!Array.isArray(value)) return null;
	const points = value.filter((point): point is FramePoint => {
		if (!point || typeof point !== "object") return false;
		const candidate = point as { x?: unknown; y?: unknown };
		return (
			typeof candidate.x === "number" &&
			Number.isFinite(candidate.x) &&
			typeof candidate.y === "number" &&
			Number.isFinite(candidate.y)
		);
	});
	return points.length >= 3 ? points : null;
}

interface SegmentManagerDialogProps {
	isOpen: boolean;
	onOpenChange: (open: boolean) => void;
	goalMapId: string;
	nodes: Node[];
}

/**
 * Teacher/admin dialog to manage goal-map segments (the "Group/Segmen"
 * step of the Kit-Build flow). Paragraph segments are created and filled
 * manually ("Add Segment"); depth-topic segments can be generated
 * automatically from the hierarchy of the map.
 */
export function SegmentManagerDialog({
	isOpen,
	onOpenChange,
	goalMapId,
	nodes,
}: SegmentManagerDialogProps) {
	const queryClient = useQueryClient();
	const { data: segments, isLoading } = useRpcQuery({
		...GoalMapRpc.listSegments({ goalMapId }),
		enabled: isOpen,
	});
	// The configurations of the map. The service adopts segments that predate
	// configurations, so the first fetch also repairs legacy data.
	const { data: configs } = useRpcQuery({
		...GoalMapRpc.listSegmentConfigs({ goalMapId }),
		enabled: isOpen,
	});
	const [activeConfigId, setActiveConfigId] = useAtom(activeSegmentConfigIdAtom);
	const [configForm, setConfigForm] = useState<{
		mode: "create" | "rename";
		name: string;
	} | null>(null);
	useEffect(() => {
		if (!isOpen) return;
		// Only seed the selection. Resetting a missing id here would fight a
		// configuration that was just created and is still being refetched.
		if (activeConfigId) return;
		setActiveConfigId(configs?.[0]?.id ?? null);
	}, [isOpen, configs, activeConfigId, setActiveConfigId]);

	const activeConfig =
		configs?.find((config) => config.id === activeConfigId) ?? configs?.[0] ?? null;
	// Segments carry their configuration; rows created before the backfill fall
	// under the map's first configuration so nothing disappears from the list.
	const configSegments = (segments ?? []).filter((segment) =>
		segment.configId
			? segment.configId === activeConfig?.id
			: activeConfig?.id === configs?.[0]?.id,
	);

	const invalidate = () => {
		void queryClient.invalidateQueries({ queryKey: GoalMapRpc.segments() });
	};

	const saveMutation = useRpcMutation(GoalMapRpc.saveSegment(), {
		operation: "save segment",
		showSuccess: true,
		successMessage: "Segment saved",
		onSuccess: () => {
			setEditing(null);
			invalidate();
		},
	});
	const deleteMutation = useRpcMutation(GoalMapRpc.deleteSegment(), {
		operation: "delete segment",
		showSuccess: true,
		successMessage: "Segment deleted",
		onSuccess: invalidate,
	});
	// Locking keeps the frame's position/size fixed in the goal-map editor.
	const lockMutation = useRpcMutation(GoalMapRpc.saveSegment(), {
		operation: "toggle segment lock",
		showSuccess: true,
		successMessage: "Lock updated",
		onSuccess: invalidate,
	});
	const autoMutation = useRpcMutation(GoalMapRpc.autoSegmentByDepth(), {
		operation: "auto segment by depth",
		showSuccess: true,
		successMessage: "Depth-topic segments generated",
		onSuccess: (created) => {
			invalidate();
			// Auto-depth writes into the depth configuration; show the result
			// instead of leaving the teacher on a different design.
			const configId = created?.[0]?.configId;
			if (configId) setActiveConfigId(configId);
		},
	});

	const createConfigMutation = useRpcMutation(GoalMapRpc.createSegmentConfig(), {
		operation: "create segment configuration",
		showSuccess: true,
		successMessage: "Configuration created",
		onSuccess: ({ id }) => {
			invalidate();
			setActiveConfigId(id);
			setConfigForm(null);
		},
	});
	const renameConfigMutation = useRpcMutation(GoalMapRpc.renameSegmentConfig(), {
		operation: "rename segment configuration",
		showSuccess: true,
		successMessage: "Configuration renamed",
		onSuccess: () => {
			invalidate();
			setConfigForm(null);
		},
	});
	const duplicateConfigMutation = useRpcMutation(GoalMapRpc.duplicateSegmentConfig(), {
		operation: "duplicate segment configuration",
		showSuccess: true,
		successMessage: "Configuration duplicated",
		onSuccess: ({ id }) => {
			invalidate();
			setActiveConfigId(id);
		},
	});
	const deleteConfigMutation = useRpcMutation(GoalMapRpc.deleteSegmentConfig(), {
		operation: "delete segment configuration",
		showSuccess: true,
		successMessage: "Configuration deleted",
		onSuccess: () => {
			// The next refetch picks the first remaining configuration.
			setActiveConfigId(null);
			invalidate();
		},
	});

	const submitConfigForm = () => {
		const name = configForm?.name.trim();
		if (!configForm || !name) return;
		if (configForm.mode === "create") {
			createConfigMutation.mutate({ goalMapId, name });
		} else if (activeConfig) {
			renameConfigMutation.mutate({ goalMapId, id: activeConfig.id, name });
		}
	};

	const confirmDeleteConfig = () => {
		if (!activeConfig) return;
		if (
			!window.confirm(
				`Hapus konfigurasi "${activeConfig.name}"? Segmen di dalamnya ikut terhapus.`,
			)
		)
			return;
		deleteConfigMutation.mutate({ goalMapId, id: activeConfig.id });
	};

	const [editing, setEditing] = useState<{
		id: string | null;
		name: string;
		color: string;
		parentId: string | null;
		nodeIds: string[];
	} | null>(null);

	const conceptNodes = nodes.filter((n) => n.type === "text");

	// Concepts already placed in another segment of this configuration, plus the
	// configuration's overall coverage, so the teacher can see what is left.
	// Direct ownership matters here: a concept a child segment owns reaches the
	// parent through the tree and must not be shown as a competing claim.
	const ownedBySegment = new Map<string, { id: string; name: string }>();
	for (const segment of configSegments) {
		for (const nodeId of directNodeIdsOf(configSegments, segment.id)) {
			ownedBySegment.set(nodeId, { id: segment.id, name: segment.name });
		}
	}
	const coveredConcepts = new Set(configSegments.flatMap((segment) => segment.nodeIds));
	// Concepts the edited segment inherits from its own subtree: shown checked
	// and locked, because re-claiming them would strip the child segment.
	const inheritedByNode = new Map<string, string>();
	if (editing?.id) {
		const descendants = descendantSegmentIds(configSegments, editing.id);
		for (const segment of configSegments) {
			if (!descendants.has(segment.id)) continue;
			for (const nodeId of directNodeIdsOf(configSegments, segment.id)) {
				inheritedByNode.set(nodeId, segment.name);
			}
		}
	}
	// A container may hold only inherited concepts; grouping alone is enough
	// for it to exist.
	const isContainer = Boolean(
		editing?.id && configSegments.some((segment) => segment.parentId === editing.id),
	);

	const openNew = () => {
		// A new segment belongs to the configuration on screen.
		setEditing({
			id: null,
			name: `Segmen ${configSegments.length + 1}`,
			color: SEGMENT_COLOR_PALETTE[configSegments.length % SEGMENT_COLOR_PALETTE.length],
			parentId: null,
			nodeIds: [],
		});
	};

	const openEdit = (segment: NonNullable<typeof segments>[number]) => {
		setEditing({
			id: segment.id,
			name: segment.name,
			color: segment.color ?? SEGMENT_COLOR_PALETTE[0],
			parentId: segment.parentId,
			nodeIds: directNodeIdsOf(configSegments, segment.id),
		});
	};

	const toggleNode = (nodeId: string) => {
		setEditing((prev) => {
			if (!prev) return prev;
			const has = prev.nodeIds.includes(nodeId);
			return {
				...prev,
				nodeIds: has
					? prev.nodeIds.filter((id) => id !== nodeId)
					: [...prev.nodeIds, nodeId],
			};
		});
	};

	const handleSave = () => {
		if (!editing || !editing.name.trim()) {
			toast.error("Nama segmen wajib diisi");
			return;
		}
		if (editing.nodeIds.length === 0 && !isContainer) {
			toast.error("Pilih minimal satu konsep untuk segmen ini");
			return;
		}
		if (!activeConfig) {
			toast.error("Konfigurasi segmentasi belum siap");
			return;
		}
		saveMutation.mutate({
			goalMapId,
			id: editing.id ?? undefined,
			name: editing.name.trim(),
			configId: activeConfig.id,
			orderIndex: editing.id
				? (segments?.find((s) => s.id === editing.id)?.orderIndex ?? 0)
				: configSegments.length,
			parentId: editing.parentId,
			color: editing.color,
			nodeIds: editing.nodeIds,
		});
	};

	const nodeLabel = (nodeId: string) => {
		const node = nodes.find((n) => n.id === nodeId);
		const label = (node?.data as { label?: string } | undefined)?.label;
		return typeof label === "string" && label ? label : nodeId;
	};

	// Frames drawn on the canvas (Blueprint-style grouping) can be imported
	// directly as segments: the frame label becomes the segment name, its
	// color is reused, and its member nodes become the segment's concepts.
	// Nested frames are excluded from membership so a frame inside a frame
	// only contributes its own concepts to the parent.
	const frames: FrameInfo[] = nodes
		.filter((n) => n.type === "group")
		.map((frame, index) => {
			const width =
				typeof frame.style?.width === "number"
					? frame.style.width
					: Number.parseFloat(String(frame.style?.width ?? ""));
			const height =
				typeof frame.style?.height === "number"
					? frame.style.height
					: Number.parseFloat(String(frame.style?.height ?? ""));
			return {
				id: frame.id,
				name: (frame.data as { label?: string }).label?.trim() || `Frame ${index + 1}`,
				color: (frame.data as { color?: string }).color ?? SEGMENT_COLOR_PALETTE[0],
				nodeIds: nodes
					.filter(
						(n) =>
							n.parentId === frame.id &&
							n.type !== "group" &&
							(n.type === "text" || n.type === "image" || n.type === "connector"),
					)
					.map((n) => n.id),
				frameBounds:
					Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0
						? { x: frame.position.x, y: frame.position.y, w: width, h: height }
						: null,
				framePolygon: toFramePolygon((frame.data as { points?: unknown }).points),
			};
		});
	const importedFrameNames = new Set(
		configSegments.map((segment) => segment.name.trim().toLowerCase()),
	);

	const importFrame = (frame: FrameInfo) => {
		if (!activeConfig) return;
		saveMutation.mutate({
			goalMapId,
			name: frame.name,
			configId: activeConfig.id,
			orderIndex: configSegments.length,
			color: frame.color,
			nodeIds: frame.nodeIds,
			frameBounds: frame.frameBounds,
			framePolygon: frame.framePolygon,
		});
	};

	// A configuration an assignment offers is live: changing it changes that
	// task for its learners, so the dialog points at duplication instead.
	const usageWarning =
		activeConfig && activeConfig.usedByAssignments.length > 0 ? (
			<div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
				<span className="font-medium">
					Dipakai oleh tugas: {activeConfig.usedByAssignments.join(", ")}.
				</span>{" "}
				Mengubah konfigurasi ini ikut mengubah tugas tersebut — duplikat konfigurasi kalau
				mau mengubah tanpa memengaruhi tugas.
			</div>
		) : null;

	return (
		<Dialog open={isOpen} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>Manage Segments</DialogTitle>
					<DialogDescription>
						Bagi peta konsep menjadi beberapa segmen. Siswa bisa menampilkan satu segmen
						atau beberapa segmen sekaligus saat mengerjakan kit.
					</DialogDescription>
				</DialogHeader>

				{isLoading ? (
					<div className="flex items-center justify-center py-8">
						<Loader2 className="size-5 animate-spin" />
					</div>
				) : editing ? (
					<div className="space-y-4">
						{usageWarning}
						<div className="space-y-1.5">
							<label className="text-sm font-medium" htmlFor="segment-name">
								Nama segmen
							</label>
							<Input
								id="segment-name"
								value={editing.name}
								onChange={(e) => setEditing({ ...editing, name: e.target.value })}
								placeholder="cth. Segmen 1 — Paragraf 1"
							/>
						</div>
						<div className="space-y-1.5">
							<span className="text-sm font-medium">Warna group</span>
							<div className="flex items-center gap-2">
								<div className="flex flex-wrap gap-1.5">
									{SEGMENT_COLOR_PALETTE.map((color) => (
										<button
											key={color}
											type="button"
											aria-label={`Pilih warna ${color}`}
											onClick={() => setEditing({ ...editing, color })}
											style={{ backgroundColor: color }}
											className={cn(
												"size-6 rounded-full border-2 transition-transform",
												editing.color.toLowerCase() === color.toLowerCase()
													? "scale-110 border-foreground"
													: "border-transparent hover:scale-105",
											)}
										/>
									))}
								</div>
								<input
									type="color"
									aria-label="Warna kustom"
									value={editing.color}
									onChange={(e) =>
										setEditing({ ...editing, color: e.target.value })
									}
									className="ml-auto size-8 cursor-pointer rounded border"
								/>
							</div>
						</div>
						<div className="space-y-1.5">
							<label className="text-sm font-medium" htmlFor="segment-parent">
								Induk segmen
							</label>
							<Select
								value={editing.parentId ?? ROOT_PARENT_VALUE}
								onValueChange={(value) =>
									setEditing({
										...editing,
										parentId: value === ROOT_PARENT_VALUE ? null : value,
									})
								}
							>
								<SelectTrigger id="segment-parent" className="w-full">
									<SelectValue placeholder="Pilih induk segmen" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value={ROOT_PARENT_VALUE}>
										Tanpa induk (tingkat atas)
									</SelectItem>
									{allowedParents(configSegments, editing.id).map((segment) => (
										<SelectItem key={segment.id} value={segment.id}>
											{segment.name}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
							<p className="text-muted-foreground text-xs">
								Konsep segmen ini ikut menjadi bagian segmen induknya.
							</p>
						</div>
						<div className="space-y-1.5">
							<div className="flex items-center justify-between gap-2">
								<label className="text-sm font-medium">
									Konsep dalam segmen ({editing.nodeIds.length} dipilih)
								</label>
								<span className="text-muted-foreground shrink-0 text-xs">
									{coveredConcepts.size}/{conceptNodes.length} tercakup ·{" "}
									{Math.max(conceptNodes.length - coveredConcepts.size, 0)} belum
								</span>
							</div>
							<div className="max-h-56 space-y-1 overflow-y-auto rounded-md border p-2">
								{conceptNodes.length === 0 && (
									<p className="text-muted-foreground p-2 text-sm">
										Peta belum punya konsep. Tambahkan konsep dulu di editor.
									</p>
								)}
								{conceptNodes.map((node) => {
									const label =
										(node.data as { label?: string }).label ?? node.id;
									const inheritedFrom = inheritedByNode.get(node.id);
									const owner = ownedBySegment.get(node.id);
									const checked = inheritedFrom
										? true
										: editing.nodeIds.includes(node.id);
									return (
										<label
											key={node.id}
											className={cn(
												"flex items-center gap-2 rounded px-2 py-1.5 text-sm",
												inheritedFrom
													? "cursor-not-allowed opacity-70"
													: "hover:bg-muted cursor-pointer",
											)}
										>
											<input
												type="checkbox"
												checked={checked}
												disabled={Boolean(inheritedFrom)}
												onChange={() => toggleNode(node.id)}
											/>
											<span className="truncate">{label}</span>
											{inheritedFrom ? (
												<span className="text-muted-foreground ml-auto shrink-0 text-[10px]">
													dari {inheritedFrom}
												</span>
											) : owner && owner.id !== editing.id ? (
												<span className="text-muted-foreground ml-auto shrink-0 text-[10px]">
													di {owner.name}
												</span>
											) : null}
										</label>
									);
								})}
							</div>
						</div>
						<DialogFooter>
							<Button variant="ghost" onClick={() => setEditing(null)}>
								Cancel
							</Button>
							<Button onClick={handleSave} disabled={saveMutation.isPending}>
								{saveMutation.isPending && (
									<Loader2 className="mr-2 size-4 animate-spin" />
								)}
								Save Segment
							</Button>
						</DialogFooter>
					</div>
				) : (
					<div className="space-y-4">
						{usageWarning}
						<div className="space-y-1.5">
							<span className="text-sm font-medium">Konfigurasi segmentasi</span>
							<div className="flex items-center gap-1">
								<Select
									value={activeConfig?.id ?? ""}
									onValueChange={setActiveConfigId}
								>
									<SelectTrigger className="w-full">
										<SelectValue placeholder="Pilih konfigurasi" />
									</SelectTrigger>
									<SelectContent>
										{(configs ?? []).map((config) => (
											<SelectItem key={config.id} value={config.id}>
												{config.name}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
								<Button
									size="icon"
									variant="outline"
									aria-label="Konfigurasi baru"
									title="Konfigurasi baru"
									onClick={() =>
										setConfigForm({
											mode: "create",
											name: `Segmentasi ${(configs?.length ?? 0) + 1}`,
										})
									}
								>
									<Plus className="size-4" />
								</Button>
								<Button
									size="icon"
									variant="outline"
									aria-label="Ganti nama konfigurasi"
									title="Ganti nama konfigurasi"
									disabled={!activeConfig}
									onClick={() =>
										activeConfig &&
										setConfigForm({ mode: "rename", name: activeConfig.name })
									}
								>
									<Pencil className="size-4" />
								</Button>
								<Button
									size="icon"
									variant="outline"
									aria-label="Duplikat konfigurasi"
									title="Duplikat konfigurasi"
									disabled={!activeConfig || duplicateConfigMutation.isPending}
									onClick={() =>
										activeConfig &&
										duplicateConfigMutation.mutate({
											goalMapId,
											id: activeConfig.id,
										})
									}
								>
									<Copy className="size-4" />
								</Button>
								<Button
									size="icon"
									variant="outline"
									aria-label="Hapus konfigurasi"
									title="Hapus konfigurasi"
									disabled={!activeConfig || deleteConfigMutation.isPending}
									onClick={confirmDeleteConfig}
								>
									<Trash2 className="size-4 text-destructive" />
								</Button>
							</div>
							{configForm ? (
								<div className="flex items-center gap-1">
									<Input
										ref={(el) => {
											el?.focus();
										}}
										value={configForm.name}
										aria-label="Nama konfigurasi"
										onChange={(e) =>
											setConfigForm({ ...configForm, name: e.target.value })
										}
										onKeyDown={(e) => {
											if (e.key === "Enter") submitConfigForm();
											if (e.key === "Escape") setConfigForm(null);
										}}
									/>
									<Button
										size="sm"
										onClick={submitConfigForm}
										disabled={
											createConfigMutation.isPending ||
											renameConfigMutation.isPending
										}
									>
										Simpan
									</Button>
									<Button
										size="sm"
										variant="ghost"
										onClick={() => setConfigForm(null)}
									>
										Batal
									</Button>
								</div>
							) : (
								<p className="text-muted-foreground text-xs">
									{(configs ?? []).length} konfigurasi · {configSegments.length}{" "}
									segmen di konfigurasi ini
								</p>
							)}
						</div>

						<div className="space-y-2">
							{configSegments.length === 0 && (
								<p className="text-muted-foreground py-4 text-center text-sm">
									Belum ada segmen di konfigurasi ini. Klik &quot;Add
									Segment&quot; untuk membuat manual, atau &quot;Auto
									Depth-Topic&quot; untuk membagi otomatis berdasarkan kedalaman
									topik.
								</p>
							)}
							{flattenSegmentTree(configSegments).map(({ segment, depth }, index) => {
								const childCount = descendantSegmentIds(
									configSegments,
									segment.id,
								).size;
								return (
									<div
										key={segment.id}
										style={{ marginLeft: depth * 18 }}
										className={cn(
											"flex items-center justify-between gap-2 rounded-md border p-3",
											depth > 0 && "border-l-2",
										)}
									>
										<div className="min-w-0">
											<div className="flex items-center gap-2">
												<span
													className="size-3 shrink-0 rounded-full border"
													style={{
														backgroundColor:
															segment.color ?? "var(--muted)",
													}}
												/>
												<span className="text-sm font-medium">
													{index + 1}. {segment.name}
												</span>
												{childCount > 0 && (
													<Badge
														variant="outline"
														className="shrink-0 text-[10px]"
													>
														{childCount} sub-segmen
													</Badge>
												)}
											</div>
											<p className="text-muted-foreground mt-1 truncate text-xs">
												{segment.nodeIds.length} konsep:{" "}
												{segment.nodeIds
													.slice(0, 4)
													.map(nodeLabel)
													.join(", ")}
												{segment.nodeIds.length > 4 ? ", …" : ""}
											</p>
										</div>
										<div className="flex shrink-0 gap-1">
											<Button
												variant="ghost"
												size="icon"
												className={
													segment.locked ? "text-amber-600" : undefined
												}
												aria-label={
													segment.locked
														? `Buka kunci ${segment.name}`
														: `Kunci ${segment.name}`
												}
												aria-pressed={segment.locked}
												title={
													segment.locked
														? "Buka kunci — frame bisa dipindah"
														: "Kunci — frame tidak bisa dipindah"
												}
												disabled={lockMutation.isPending}
												onClick={() =>
													lockMutation.mutate({
														goalMapId,
														id: segment.id,
														name: segment.name,
														configId: segment.configId,
														orderIndex: segment.orderIndex,
														color: segment.color ?? undefined,
														parentId: segment.parentId,
														nodeIds: directNodeIdsOf(
															configSegments,
															segment.id,
														),
														locked: !segment.locked,
													})
												}
											>
												{segment.locked ? (
													<Lock className="size-4" />
												) : (
													<Unlock className="size-4 text-muted-foreground" />
												)}
											</Button>
											<Button
												variant="ghost"
												size="sm"
												onClick={() => openEdit(segment)}
											>
												Edit
											</Button>
											<Button
												variant="ghost"
												size="icon"
												aria-label={`Hapus ${segment.name}`}
												onClick={() => {
													const suffix =
														childCount > 0
															? ` beserta ${childCount} sub-segmen di dalamnya`
															: "";
													if (
														window.confirm(
															`Hapus segmen "${segment.name}"${suffix}?`,
														)
													) {
														deleteMutation.mutate({ id: segment.id });
													}
												}}
												disabled={deleteMutation.isPending}
											>
												<Trash2 className="size-4 text-destructive" />
											</Button>
										</div>
									</div>
								);
							})}
						</div>

						{frames.length > 0 && (
							<div className="space-y-2">
								<div className="flex items-center gap-2">
									<span className="text-sm font-medium">Frame di canvas</span>
									<Badge variant="outline" className="text-xs">
										{frames.length} frame
									</Badge>
								</div>
								<p className="text-muted-foreground text-xs">
									Frame yang kamu buat dengan tombol Frame di editor bisa
									dijadikan segmen langsung: nama, warna, dan konsep di dalamnya
									ikut otomatis.
								</p>
								<div className="max-h-44 space-y-1 overflow-y-auto rounded-md border p-2">
									{frames.map((frame) => {
										const imported = importedFrameNames.has(
											frame.name.toLowerCase(),
										);
										return (
											<div
												key={frame.id}
												className="flex items-center justify-between gap-2 rounded px-2 py-1.5 text-sm"
											>
												<div className="flex min-w-0 items-center gap-2">
													<span
														className="size-3 shrink-0 rounded-full border"
														style={{ backgroundColor: frame.color }}
													/>
													<span className="truncate">{frame.name}</span>
													<span className="text-muted-foreground shrink-0 text-xs">
														{frame.nodeIds.length} konsep
													</span>
												</div>
												{imported ? (
													<Badge
														variant="secondary"
														className="shrink-0 text-xs"
													>
														Terimpor
													</Badge>
												) : (
													<Button
														variant="ghost"
														size="sm"
														className="shrink-0"
														onClick={() => importFrame(frame)}
														disabled={
															saveMutation.isPending ||
															frame.nodeIds.length === 0
														}
														title={
															frame.nodeIds.length === 0
																? "Frame ini belum berisi konsep"
																: `Jadikan segmen "${frame.name}"`
														}
													>
														Jadikan Segmen
													</Button>
												)}
											</div>
										);
									})}
								</div>
							</div>
						)}

						<Separator />

						<DialogFooter className="sm:justify-between">
							<Button variant="outline" onClick={openNew}>
								<Plus className="mr-2 size-4" />
								Add Segment
							</Button>
							<Button
								variant="secondary"
								onClick={() => {
									if (activeConfig) {
										autoMutation.mutate({
											goalMapId,
											configId: activeConfig.id,
										});
									}
								}}
								disabled={
									!activeConfig ||
									autoMutation.isPending ||
									conceptNodes.length === 0
								}
								title="Membagi konsep otomatis berdasarkan kedalaman hierarki topik (dari konsep umum ke spesifik). Mengganti segmen di konfigurasi ini."
							>
								{autoMutation.isPending ? (
									<Loader2 className="mr-2 size-4 animate-spin" />
								) : (
									<Sparkles className="mr-2 size-4" />
								)}
								Auto Depth-Topic
							</Button>
						</DialogFooter>
					</div>
				)}
			</DialogContent>
		</Dialog>
	);
}
