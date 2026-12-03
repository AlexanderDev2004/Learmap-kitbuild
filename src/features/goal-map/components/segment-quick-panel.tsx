import {
	AlertTriangle,
	ArrowDown,
	ArrowUp,
	Link2,
	Loader2,
	PanelRightClose,
	Pencil,
	Plus,
	Settings2,
	Trash2,
	X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import type {
	MapSegmentOutput,
	SegmentConfigOutput,
} from "@/features/goal-map/lib/map-segment-service";
import { SEGMENT_COLOR_PALETTE } from "@/features/goal-map/lib/map-segment-service";
import type { Node } from "@/features/learner-map/lib/comparator";
import { cn } from "@/lib/utils";

export type SegmentDraftView = {
	id: string | null;
	name: string;
	color: string;
	conceptIds: string[];
	linkIds: string[];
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
	pending: PendingSegmentView[];
	conflict: SegmentConflictView | null;
	saving: boolean;
	onClose: () => void;
	onOpenAdvanced: () => void;
	onStartDraft: () => void;
	onCancelDraft: () => void;
	onDraftNameChange: (name: string) => void;
	onDraftColorChange: (color: string) => void;
	onRemoveConcept: (nodeId: string) => void;
	onRemoveLink: (nodeId: string) => void;
	onResolveConflict: (move: boolean) => void;
	onAddPending: () => void;
	onSave: () => void;
	onRemovePending: (index: number) => void;
	onEditSegment: (segment: MapSegmentOutput) => void;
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
	pending,
	conflict,
	saving,
	onClose,
	onOpenAdvanced,
	onStartDraft,
	onCancelDraft,
	onDraftNameChange,
	onDraftColorChange,
	onRemoveConcept,
	onRemoveLink,
	onResolveConflict,
	onAddPending,
	onSave,
	onRemovePending,
	onEditSegment,
	onDeleteSegment,
	onReorderSegment,
	onFocusSegment,
}: SegmentQuickPanelProps) {
	const [focusedSegmentId, setFocusedSegmentId] = useState<string | null>(null);
	const nameInputRef = useRef<HTMLInputElement>(null);
	const draftActive = Boolean(draft);
	const selectedCount = draft ? draft.conceptIds.length + draft.linkIds.length : 0;
	const editing = Boolean(draft?.id);

	useEffect(() => {
		if (draftActive) nameInputRef.current?.focus();
	}, [draftActive]);
	const canSave = !saving && (pending.length > 0 || selectedCount > 0);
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
							<span className="text-muted-foreground text-[11px]">Konsep & link</span>
							<span className="text-muted-foreground text-[10px]">
								{selectedCount} dipilih
							</span>
						</div>

						<div className="flex min-h-6 flex-wrap gap-1">
							{draft.conceptIds.map((nodeId) => (
								<span
									key={nodeId}
									className="inline-flex max-w-full items-center gap-1 rounded-full border bg-background px-2 py-0.5 text-[10px]"
								>
									<span className="truncate">{nodeLabel(nodes, nodeId)}</span>
									<button
										type="button"
										className="text-muted-foreground hover:text-foreground shrink-0"
										aria-label={`Hapus ${nodeLabel(nodes, nodeId)} dari segmen`}
										onClick={() => onRemoveConcept(nodeId)}
									>
										<X className="size-3" />
									</button>
								</span>
							))}
							{draft.linkIds.map((nodeId) => (
								<span
									key={nodeId}
									className="inline-flex max-w-full items-center gap-1 rounded-full border border-dashed bg-background px-2 py-0.5 text-[10px] text-muted-foreground"
								>
									<Link2 className="size-3 shrink-0" />
									<span className="truncate">{nodeLabel(nodes, nodeId)}</span>
									<button
										type="button"
										className="hover:text-foreground shrink-0"
										aria-label={`Hapus ${nodeLabel(nodes, nodeId)} dari segmen`}
										onClick={() => onRemoveLink(nodeId)}
									>
										<X className="size-3" />
									</button>
								</span>
							))}
							{selectedCount === 0 && (
								<span className="text-muted-foreground text-[10px]">
									Klik konsep di canvas untuk mulai.
								</span>
							)}
						</div>

						<p className="text-muted-foreground text-[10px] leading-4">
							Klik konsep untuk menambah atau menghapus. Link ikut otomatis saat kedua
							konsepnya dipilih; klik link di canvas untuk mengubahnya.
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
							{segments.map((segment, index) => {
								const active = focusedSegmentId === segment.id;
								return (
									<div
										key={segment.id}
										className={cn(
											"flex items-center gap-1 rounded-md border px-1 py-1",
											active && "border-primary/40 bg-primary/5",
										)}
									>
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
															index % SEGMENT_COLOR_PALETTE.length
														],
												}}
											/>
											<span className="min-w-0 flex-1">
												<span
													className="block truncate text-[11px]"
													title={segment.name}
												>
													{index + 1}. {segment.name}
												</span>
												<span className="text-muted-foreground block text-[9px]">
													{segment.nodeIds.length} node
												</span>
											</span>
										</button>
										<div className="flex shrink-0 items-center gap-0.5">
											<Button
												variant="ghost"
												size="icon"
												className="size-6"
												aria-label={`Naikkan ${segment.name}`}
												title="Naikkan urutan"
												onClick={() => onReorderSegment(segment, "up")}
												disabled={index === 0 || saving}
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
												disabled={index === segments.length - 1 || saving}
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
								);
							})}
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
