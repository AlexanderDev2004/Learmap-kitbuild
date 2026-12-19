import {
	AlertTriangle,
	ArrowDown,
	ArrowUp,
	Bold,
	ChevronDown,
	ChevronRight,
	Link2,
	Loader2,
	Lock,
	PanelRightClose,
	Pencil,
	Plus,
	Settings2,
	Trash2,
	Unlock,
	X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import type {
	MapSegmentOutput,
	SegmentConfigOutput,
} from "@/features/goal-map/lib/map-segment-service";
import { SEGMENT_COLOR_PALETTE } from "@/features/goal-map/lib/segment-colors";
import { buildSegmentChildren, ROOT_SEGMENT_KEY } from "@/features/goal-map/lib/segment-tree";
import type { Node } from "@/features/learner-map/lib/comparator";
import { cn } from "@/lib/utils";

export type SegmentDraftView = {
	id: string | null;
	name: string;
	color: string;
	conceptIds: string[];
	linkIds: string[];
	/** Parent when the draft creates a child segment; null = root level. */
	parentId?: string | null;
	/** Display name of that parent, when it is already known. */
	parentName?: string | null;
	/** Editing a segment that already has nested children (may hold none). */
	hasChildren?: boolean;
};

/** A concept the draft inherits from one of its child segments. */
export type InheritedComponentView = {
	nodeId: string;
	sourceName: string;
};

export type PendingSegmentView = {
	name: string;
	color: string;
	nodeCount: number;
};

export type SegmentConflictView = {
	nodeId: string;
	nodeLabel: string;
	segmentName: string;
};

type SegmentQuickPanelProps = {
	activeConfig: SegmentConfigOutput | null;
	segments: MapSegmentOutput[];
	nodes: Node[];
	draft: SegmentDraftView | null;
	/** Concepts the draft already owns through its child segments. */
	draftInherited?: InheritedComponentView[];
	pending: PendingSegmentView[];
	conflict: SegmentConflictView | null;
	saving: boolean;
	onClose: () => void;
	onOpenAdvanced: () => void;
	onStartDraft: () => void;
	/** Start a draft nested under the given segment. */
	onAddChildSegment?: (segment: MapSegmentOutput) => void;
	onCancelDraft: () => void;
	onDraftNameChange: (name: string) => void;
	onDraftColorChange: (color: string) => void;
	onRemoveConcept: (nodeId: string) => void;
	onRemoveLink: (nodeId: string) => void;
	onEditComponent: (nodeId: string) => void;
	onResolveConflict: (move: boolean) => void;
	onAddPending: () => void;
	onSave: () => void;
	onRemovePending: (index: number) => void;
	onEditSegment: (segment: MapSegmentOutput) => void;
	/** Toggle whether the segment's frame position/size is locked. */
	onToggleLock: (segment: MapSegmentOutput) => void;
	onDeleteSegment: (segment: MapSegmentOutput) => void;
	onReorderSegment: (segment: MapSegmentOutput, direction: "up" | "down") => void;
	onFocusSegment: (segment: MapSegmentOutput) => void;
};

function nodeLabel(nodes: Node[], nodeId: string): string {
	const node = nodes.find((candidate) => candidate.id === nodeId);
	const label = (node?.data as { label?: unknown } | undefined)?.label;
	return typeof label === "string" && label.trim() ? label : nodeId;
}

function ColorSwatch({
	color,
	selected,
	onClick,
}: {
	color: string;
	selected: boolean;
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			aria-label={`Pilih warna ${color}`}
			aria-pressed={selected}
			onClick={onClick}
			className={cn(
				"size-6 rounded-full border-2 transition-transform",
				selected ? "scale-110 border-foreground" : "border-transparent hover:scale-105",
			)}
			style={{ backgroundColor: color }}
		/>
	);
}

export function SegmentQuickPanel({
	activeConfig,
	segments,
	nodes,
	draft,
	draftInherited = [],
	pending,
	conflict,
	saving,
	onClose,
	onOpenAdvanced,
	onStartDraft,
	onAddChildSegment,
	onCancelDraft,
	onDraftNameChange,
	onDraftColorChange,
	onRemoveConcept,
	onRemoveLink,
	onEditComponent,
	onResolveConflict,
	onAddPending,
	onSave,
	onRemovePending,
	onEditSegment,
	onToggleLock,
	onDeleteSegment,
	onReorderSegment,
	onFocusSegment,
}: SegmentQuickPanelProps) {
	const [focusedSegmentId, setFocusedSegmentId] = useState<string | null>(null);
	const [collapsedSegmentIds, setCollapsedSegmentIds] = useState<ReadonlySet<string>>(
		() => new Set(),
	);
	const nameInputRef = useRef<HTMLInputElement>(null);
	const draftActive = Boolean(draft);
	const selectedCount = draft ? draft.conceptIds.length + draft.linkIds.length : 0;
	const editing = Boolean(draft?.id);
	// Saved segments as a tree: a parent lists its children nested beneath it.
	const segmentChildren = buildSegmentChildren(segments);
	const rootSegments = segmentChildren.get(ROOT_SEGMENT_KEY) ?? [];
	const toggleSegmentCollapsed = (segmentId: string) => {
		setCollapsedSegmentIds((current) => {
			const next = new Set(current);
			if (next.has(segmentId)) next.delete(segmentId);
			else next.add(segmentId);
			return next;
		});
	};
	// Reorder only ever swaps a segment with a sibling, so the arrows are
	// disabled at each level's edges instead of the list's global edges.
	const siblingPosition = (segment: MapSegmentOutput) => {
		const parentId = segment.parentId ?? null;
		const siblings = segments
			.filter((candidate) => (candidate.parentId ?? null) === parentId)
			.sort((a, b) => a.orderIndex - b.orderIndex);
		const index = siblings.findIndex((candidate) => candidate.id === segment.id);
		return { index, total: siblings.length };
	};

	useEffect(() => {
		if (draftActive) nameInputRef.current?.focus();
	}, [draftActive]);
	const canSave =
		!saving &&
		(pending.length > 0 ||
			selectedCount > 0 ||
			Boolean(editing && draft?.hasChildren) ||
			Boolean(editing && draftInherited.length > 0));
	const canAddPending = !saving && !editing && Boolean(draft?.name.trim()) && selectedCount > 0;
	const configWarning =
		activeConfig && activeConfig.usedByAssignments.length > 0 ? (
			<div className="rounded-md border border-amber-300 bg-amber-50 px-2.5 py-2 text-[11px] leading-4 text-amber-900">
				<span className="font-medium">
					Dipakai tugas: {activeConfig.usedByAssignments.join(", ")}.
				</span>{" "}
				Perubahan memengaruhi siswa. Duplikat konfigurasi lewat Advanced.
			</div>
		) : null;

	// One saved segment row plus, when it has children, the nested list of its
	// sub-segments. Labels read like an outline (1, 1.1, 1.2) so a child is
	// visibly a branch of the segment above it.
	const renderSegmentBranch = (segment: MapSegmentOutput, label: string): ReactNode => {
		const children = segmentChildren.get(segment.id) ?? [];
		const active = focusedSegmentId === segment.id;
		const collapsed = collapsedSegmentIds.has(segment.id);
		const { index: siblingIndex, total: siblingTotal } = siblingPosition(segment);
		return (
			<div key={segment.id} className="space-y-1">
				<div
					className={cn(
						"group flex items-center gap-1 rounded-md border px-1 py-1",
						active && "border-primary/40 bg-primary/5",
						children.length > 0 && !active && "bg-muted/30",
					)}
				>
					{children.length > 0 ? (
						<Button
							variant="ghost"
							size="icon"
							className="text-muted-foreground size-4 shrink-0"
							aria-label={
								collapsed
									? `Tampilkan sub-segmen ${segment.name}`
									: `Sembunyikan sub-segmen ${segment.name}`
							}
							aria-expanded={!collapsed}
							title={collapsed ? "Tampilkan sub-segmen" : "Sembunyikan sub-segmen"}
							onClick={() => toggleSegmentCollapsed(segment.id)}
						>
							{collapsed ? (
								<ChevronRight className="size-3" />
							) : (
								<ChevronDown className="size-3" />
							)}
						</Button>
					) : (
						<span className="size-4 shrink-0" aria-hidden />
					)}
					<button
						type="button"
						className="flex min-w-0 flex-1 items-center gap-2 rounded px-1 py-0.5 text-left"
						onClick={() => {
							setFocusedSegmentId(segment.id);
							onFocusSegment(segment);
						}}
						title={`Tampilkan ${segment.name} di canvas`}
					>
						<span
							className="size-2.5 shrink-0 rounded-full"
							style={{
								backgroundColor:
									segment.color ??
									SEGMENT_COLOR_PALETTE[
										siblingIndex % SEGMENT_COLOR_PALETTE.length
									],
							}}
						/>
						<span className="min-w-0 flex-1">
							<span className="block truncate text-[11px]" title={segment.name}>
								<span className="text-muted-foreground tabular-nums">{label}</span>{" "}
								{segment.name}
							</span>
							<span className="text-muted-foreground block text-[9px]">
								{segment.nodeIds.length} node
								{children.length > 0 ? ` · ${children.length} anak` : ""}
							</span>
						</span>
					</button>
					<div className="flex max-w-0 shrink-0 items-center gap-0.5 overflow-hidden opacity-0 transition-[max-width,opacity] group-hover:max-w-44 group-hover:opacity-100 group-focus-within:max-w-44 group-focus-within:opacity-100 pointer-coarse:max-w-44 pointer-coarse:opacity-100">
						{onAddChildSegment && (
							<Button
								variant="ghost"
								size="icon"
								className="size-6"
								aria-label={`Tambah segmen anak dari ${segment.name}`}
								title="Tambah segmen anak"
								onClick={() => onAddChildSegment(segment)}
								disabled={saving}
							>
								<Plus className="size-3" />
							</Button>
						)}
						<Button
							variant="ghost"
							size="icon"
							className="size-6"
							aria-label={`Naikkan ${segment.name}`}
							title="Naikkan urutan"
							onClick={() => onReorderSegment(segment, "up")}
							disabled={siblingIndex <= 0 || saving}
						>
							<ArrowUp className="size-3" />
						</Button>
						<Button
							variant="ghost"
							size="icon"
							className="size-6"
							aria-label={`Turunkan ${segment.name}`}
							title="Turunkan urutan"
							onClick={() => onReorderSegment(segment, "down")}
							disabled={siblingIndex >= siblingTotal - 1 || saving}
						>
							<ArrowDown className="size-3" />
						</Button>
						<Button
							variant="ghost"
							size="icon"
							className="size-6"
							aria-label={`Edit ${segment.name}`}
							title="Edit segmen"
							onClick={() => onEditSegment(segment)}
							disabled={saving}
						>
							<Pencil className="size-3" />
						</Button>
						<Button
							variant="ghost"
							size="icon"
							className={cn(
								"size-6",
								segment.locked
									? "text-amber-600 hover:text-amber-700"
									: "text-muted-foreground",
							)}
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
							onClick={() => onToggleLock(segment)}
							disabled={saving}
						>
							{segment.locked ? (
								<Lock className="size-3" />
							) : (
								<Unlock className="size-3" />
							)}
						</Button>
						<Button
							variant="ghost"
							size="icon"
							className="size-6 text-destructive"
							aria-label={`Hapus ${segment.name}`}
							title="Hapus segmen"
							onClick={() => onDeleteSegment(segment)}
							disabled={saving}
						>
							<Trash2 className="size-3" />
						</Button>
					</div>
				</div>
				{children.length > 0 && !collapsed && (
					<div className="ml-2 space-y-1 border-l pl-1.5">
						{children.map((child, index) =>
							renderSegmentBranch(child, `${label}.${index + 1}`),
						)}
					</div>
				)}
			</div>
		);
	};

	return (
		<aside
			className="absolute top-16 right-3 bottom-20 z-30 flex w-[320px] max-w-[calc(100%-1.5rem)] flex-col overflow-hidden rounded-xl border bg-background/95 shadow-lg backdrop-blur-sm sm:top-3"
			aria-label="Panel Tambah Segmen"
		>
			<header className="flex items-start justify-between gap-2 border-b px-3 py-2.5">
				<div className="min-w-0">
					<div className="flex items-center gap-2">
						<h2 className="text-sm font-medium">Segmen</h2>
						<Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
							{segments.length} tersimpan
						</Badge>
					</div>
					<p className="text-muted-foreground mt-0.5 truncate text-[11px]">
						{activeConfig?.name ?? "Konfigurasi belum siap"}
					</p>
				</div>
				<div className="flex shrink-0 items-center gap-0.5">
					<Button
						variant="ghost"
						size="icon"
						className="size-7"
						title="Kelola konfigurasi dan Auto Depth-Topic"
						aria-label="Buka pengelolaan segmen lanjutan"
						onClick={onOpenAdvanced}
					>
						<Settings2 className="size-3.5" />
					</Button>
					<Button
						variant="ghost"
						size="icon"
						className="size-7"
						title="Tutup panel"
						aria-label="Tutup panel segmen"
						onClick={onClose}
					>
						<PanelRightClose className="size-3.5" />
					</Button>
				</div>
			</header>

			<div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
				{configWarning}

				<Button
					variant="outline"
					size="sm"
					className="w-full justify-start"
					onClick={onStartDraft}
					disabled={saving || !activeConfig}
				>
					<Plus className="size-3.5" />
					{draft ? "Draft baru" : "Tambah Segmen"}
				</Button>

				{draft ? (
					<div className="space-y-2.5 rounded-lg border bg-muted/20 p-2.5">
						<div className="flex items-center justify-between gap-2">
							<span className="text-xs font-medium">
								{editing ? "Edit segmen" : "Draft segmen"}
							</span>
							{editing && (
								<Badge variant="outline" className="h-5 px-1.5 text-[10px]">
									Mengedit
								</Badge>
							)}
						</div>
						{draft.parentName && (
							<p className="text-muted-foreground text-[10px]">
								Segmen anak dari{" "}
								<span className="font-medium">{draft.parentName}</span>
							</p>
						)}

						<div className="space-y-1">
							<label
								className="text-muted-foreground text-[11px]"
								htmlFor="quick-segment-name"
							>
								Nama segmen
							</label>
							<Input
								ref={nameInputRef}
								id="quick-segment-name"
								value={draft.name}
								onChange={(event) => onDraftNameChange(event.target.value)}
								placeholder="cth. Segmen 1 — Paragraf 1"
								className="h-8 text-xs"
							/>
						</div>

						<div className="flex items-center justify-between gap-2">
							<div className="flex flex-wrap items-center gap-1.5">
								{SEGMENT_COLOR_PALETTE.map((color) => (
									<ColorSwatch
										key={color}
										color={color}
										selected={draft.color.toLowerCase() === color.toLowerCase()}
										onClick={() => onDraftColorChange(color)}
									/>
								))}
							</div>
							<input
								type="color"
								aria-label="Warna kustom segmen"
								value={draft.color}
								onChange={(event) => onDraftColorChange(event.target.value)}
								className="size-7 cursor-pointer rounded border bg-transparent"
							/>
						</div>

						<div className="flex items-center justify-between gap-2">
							<span className="text-muted-foreground text-[11px]">
								Komponen segmen
							</span>
							<span className="text-muted-foreground text-[10px]">
								{selectedCount} dipilih
							</span>
						</div>

						<div className="space-y-1">
							{draft.conceptIds.length > 0 && (
								<span className="text-muted-foreground block text-[10px] font-medium uppercase tracking-wide">
									Konsep
								</span>
							)}
							{draft.conceptIds.map((nodeId) => {
								const label = nodeLabel(nodes, nodeId);
								return (
									<div
										key={nodeId}
										className="flex items-center gap-1.5 rounded-md border bg-background px-2 py-1"
									>
										<span
											className="bg-primary size-1.5 shrink-0 rounded-full"
											aria-hidden
										/>
										<span
											className="min-w-0 flex-1 truncate text-[11px] font-semibold"
											title={label}
										>
											{label}
										</span>
										<button
											type="button"
											className="text-muted-foreground hover:text-foreground flex size-6 shrink-0 items-center justify-center rounded-md hover:bg-muted"
											aria-label={`Edit ${label}`}
											title="Edit konsep"
											onClick={() => onEditComponent(nodeId)}
										>
											<Pencil className="size-3.5" />
										</button>
										<button
											type="button"
											className="text-muted-foreground hover:text-foreground flex size-6 shrink-0 items-center justify-center rounded-md hover:bg-muted"
											aria-label={`Hapus ${label} dari segmen`}
											title="Hapus dari segmen"
											onClick={() => onRemoveConcept(nodeId)}
										>
											<X className="size-3.5" />
										</button>
									</div>
								);
							})}
							{draft.linkIds.length > 0 && (
								<span className="text-muted-foreground block pt-1 text-[10px] font-medium uppercase tracking-wide">
									Link
								</span>
							)}
							{draft.linkIds.map((nodeId) => {
								const label = nodeLabel(nodes, nodeId);
								return (
									<div
										key={nodeId}
										className="text-muted-foreground flex items-center gap-1.5 rounded-md border border-dashed bg-background px-2 py-1"
									>
										<Link2 className="size-3 shrink-0" />
										<span
											className="min-w-0 flex-1 truncate text-[11px] font-semibold"
											title={label}
										>
											{label}
										</span>
										<button
											type="button"
											className="hover:text-foreground flex size-6 shrink-0 items-center justify-center rounded-md hover:bg-muted"
											aria-label={`Edit ${label}`}
											title="Edit link"
											onClick={() => onEditComponent(nodeId)}
										>
											<Pencil className="size-3.5" />
										</button>
										<button
											type="button"
											className="hover:text-foreground flex size-6 shrink-0 items-center justify-center rounded-md hover:bg-muted"
											aria-label={`Hapus ${label} dari segmen`}
											title="Hapus dari segmen"
											onClick={() => onRemoveLink(nodeId)}
										>
											<X className="size-3.5" />
										</button>
									</div>
								);
							})}
							{draftInherited.length > 0 && (
								<div className="space-y-1">
									<span className="text-muted-foreground text-[10px]">
										Ikut dari segmen anak
									</span>
									{draftInherited.map(({ nodeId, sourceName }) => {
										const label = nodeLabel(nodes, nodeId);
										return (
											<div
												key={nodeId}
												className="flex items-center gap-1.5 rounded-md border border-dashed bg-muted/40 px-2 py-1"
											>
												<span
													className="bg-muted-foreground size-1.5 shrink-0 rounded-full"
													aria-hidden
												/>
												<span
													className="text-muted-foreground min-w-0 flex-1 truncate text-[11px]"
													title={label}
												>
													{label}
												</span>
												<span className="text-muted-foreground shrink-0 text-[9px]">
													dari {sourceName}
												</span>
												<button
													type="button"
													className="text-muted-foreground hover:text-foreground flex size-6 shrink-0 items-center justify-center rounded-md hover:bg-muted"
													aria-label={`Edit ${label}`}
													title="Edit konsep"
													onClick={() => onEditComponent(nodeId)}
												>
													<Pencil className="size-3.5" />
												</button>
											</div>
										);
									})}
								</div>
							)}
							{selectedCount === 0 && draftInherited.length === 0 && (
								<span className="text-muted-foreground text-[10px]">
									Klik konsep di canvas untuk mulai.
								</span>
							)}
						</div>

						<p className="text-muted-foreground flex items-start gap-1 text-[10px] leading-4">
							<Bold className="mt-0.5 size-3 shrink-0" aria-hidden />
							<span>
								Klik konsep atau link di canvas untuk memilih (bergaris tebal +
								centang = terpilih, klik lagi untuk membatalkan). Komponen terpilih
								masuk daftar ini dan bisa diedit lewat ikon pensil. Link ikut
								otomatis saat kedua konsepnya dipilih.
							</span>
						</p>

						{conflict && (
							<div
								role="alert"
								className="rounded-md border border-amber-300 bg-amber-50 p-2 text-[10px] leading-4 text-amber-900"
							>
								<div className="flex items-start gap-1.5">
									<AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
									<span>
										<span className="font-medium">
											{conflict.nodeLabel} sudah ada di {conflict.segmentName}
											.
										</span>{" "}
										Pindahkan konsep ini ke segmen yang sedang dibuat?
									</span>
								</div>
								<div className="mt-1.5 flex justify-end gap-1">
									<Button
										variant="ghost"
										size="sm"
										className="h-7 px-2 text-[10px]"
										onClick={() => onResolveConflict(false)}
									>
										Batal
									</Button>
									<Button
										size="sm"
										className="h-7 px-2 text-[10px]"
										onClick={() => onResolveConflict(true)}
									>
										Pindahkan
									</Button>
								</div>
							</div>
						)}

						<div className="flex gap-1.5">
							{!editing && (
								<Button
									variant="outline"
									size="sm"
									className="h-8 flex-1 px-2 text-[10px]"
									onClick={onAddPending}
									disabled={!canAddPending}
								>
									Tambah ke Daftar
								</Button>
							)}
							<Button
								size="sm"
								className="h-8 flex-1 px-2 text-[10px]"
								onClick={onSave}
								disabled={!canSave}
							>
								{saving && <Loader2 className="size-3 animate-spin" />}
								{editing ? "Simpan Perubahan" : "Simpan Segmen"}
							</Button>
						</div>
						<Button
							variant="ghost"
							size="sm"
							className="h-7 w-full text-[10px]"
							onClick={onCancelDraft}
							disabled={saving}
						>
							Batal
						</Button>
					</div>
				) : (
					<p className="text-muted-foreground text-[11px] leading-4">
						Klik <span className="font-medium">Tambah Segmen</span>, lalu pilih konsep
						di canvas. Frame akan dibuat otomatis.
					</p>
				)}

				{pending.length > 0 && (
					<div className="space-y-1.5">
						<div className="flex items-center justify-between">
							<span className="text-muted-foreground text-[11px]">
								Draft siap disimpan
							</span>
							<Badge variant="outline" className="h-5 px-1.5 text-[10px]">
								{pending.length}
							</Badge>
						</div>
						<div className="space-y-1">
							{pending.map((item, index) => (
								<div
									key={`${item.name}-${index}`}
									className="flex items-center gap-2 rounded-md border bg-muted/20 px-2 py-1.5"
								>
									<span
										className="size-2.5 shrink-0 rounded-full"
										style={{ backgroundColor: item.color }}
									/>
									<div className="min-w-0 flex-1">
										<p className="truncate text-[11px]">{item.name}</p>
										<p className="text-muted-foreground text-[9px]">
											{item.nodeCount} node
										</p>
									</div>
									<Button
										variant="ghost"
										size="icon"
										className="size-6 text-muted-foreground"
										aria-label={`Hapus draft ${item.name}`}
										onClick={() => onRemovePending(index)}
										disabled={saving}
									>
										<X className="size-3" />
									</Button>
								</div>
							))}
						</div>
						{!draft && (
							<Button
								size="sm"
								className="h-8 w-full text-[10px]"
								onClick={onSave}
								disabled={!canSave}
							>
								{saving && <Loader2 className="size-3 animate-spin" />}
								Simpan {pending.length} Segmen
							</Button>
						)}
					</div>
				)}

				<Separator />

				<div className="space-y-1.5">
					<div className="flex items-center justify-between">
						<span className="text-muted-foreground text-[11px]">Segmen tersimpan</span>
						<span className="text-muted-foreground text-[9px]">
							{segments.length} segmen
						</span>
					</div>

					{segments.length === 0 ? (
						<p className="text-muted-foreground rounded-md border border-dashed px-2 py-3 text-center text-[10px]">
							Belum ada segmen di konfigurasi ini.
						</p>
					) : (
						<div className="space-y-1">
							{rootSegments.map((segment, index) =>
								renderSegmentBranch(segment, `${index + 1}`),
							)}
						</div>
					)}
				</div>
			</div>

			<footer className="border-t px-3 py-2">
				<Button
					variant="ghost"
					size="sm"
					className="text-muted-foreground h-7 w-full justify-start px-1 text-[10px]"
					onClick={onOpenAdvanced}
				>
					<Settings2 className="size-3" />
					Kelola konfigurasi & Auto Depth-Topic
				</Button>
			</footer>
		</aside>
	);
}
