import type { Node, NodeProps } from "@xyflow/react";
import { Handle, NodeResizeControl, Position } from "@xyflow/react";
import { Lock, Trash2, Unlock } from "lucide-react";
import { memo, useState } from "react";

import type { FramePoint } from "@/features/goal-map/lib/frame-polygon";
import { rotatePointAround } from "@/features/goal-map/lib/frame-polygon";
import { SEGMENT_COLOR_PALETTE } from "@/features/goal-map/lib/segment-colors";
import { useNodeContext } from "@/features/kit/lib/node-context";
import { cn } from "@/lib/utils";

type SegmentVerdictTone = "correct" | "partial" | "missing" | "none";

type SegmentFrameNodeData = {
	label: string;
	color: string;
	/** Vertical px offset so headers of overlapping frames never collide. */
	headerOffset?: number;
	/** Show resize handles for a draft frame without selecting it. */
	showResizer?: boolean;
	/** Free-form outline as percentages of the frame box; absent = rectangle. */
	polygon?: readonly FramePoint[];
	/** Rotation of the frame outline in degrees around the box centre. */
	rotation?: number;
	/** Optional diagnosis badge shown next to the label (Analyzer view). */
	verdict?: { text: string; tone: SegmentVerdictTone };
	/** Locked frames cannot be dragged, resized, or polygon-edited. */
	locked?: boolean;
	onDelete?: () => void;
	/** Toggle the segment's lock (frame stops moving/resizing). */
	onToggleLock?: () => void;
};

const RESIZE_HANDLE_POSITIONS = [
	"top-left",
	"top",
	"top-right",
	"right",
	"bottom-right",
	"bottom",
	"bottom-left",
	"left",
] as const;

const VERDICT_STYLES: Record<SegmentVerdictTone, string> = {
	correct: "bg-emerald-100 text-emerald-800 border-emerald-300",
	partial: "bg-amber-100 text-amber-800 border-amber-300",
	missing: "bg-red-100 text-red-800 border-red-300",
	none: "bg-muted text-muted-foreground border-border",
};

/**
 * Frame drawn behind a map segment's nodes in the goal-map (Kit-Build) editor
 * so teachers and admins can see which nodes belong to which segment. The box
 * can be dragged and resized ("box modeling"); its bounds persist to the
 * segment in the database. The frame itself is not part of the saved map —
 * rename/recolor happens via the Segment dialog.
 */
function SegmentFrameNodeComponent({
	id,
	data,
	selected,
}: Partial<NodeProps<Node<SegmentFrameNodeData>>>) {
	const { onUpdateNodeData, readOnly } = useNodeContext();
	const [renaming, setRenaming] = useState(false);
	const [draftLabel, setDraftLabel] = useState(data?.label ?? "");
	const label = data?.label ?? "Segmen";
	const commitRename = () => {
		const trimmed = draftLabel.trim();
		if (trimmed && trimmed !== label && id) {
			onUpdateNodeData?.(id, { label: trimmed });
		}
		setRenaming(false);
	};
	const color = data?.color ?? "#64748b";
	const rotation = data?.rotation ?? 0;
	const rotatedStyle =
		rotation === 0
			? undefined
			: { transform: `rotate(${rotation}deg)`, transformOrigin: "center" };
	const polygon = Array.isArray(data?.polygon) && data.polygon.length >= 3 ? data.polygon : null;
	const topVertex = polygon
		? polygon.reduce((highest, point) => (point.y < highest.y ? point : highest), polygon[0])
		: null;
	// On a rotated frame the label follows the turned top edge so it stays
	// attached to the outline instead of the axis-aligned box corner.
	const rotatedTop =
		rotation !== 0 ? rotatePointAround({ x: 50, y: 0 }, { x: 50, y: 50 }, rotation) : null;
	const labelStyle = topVertex
		? {
				left: `${topVertex.x}%`,
				top: `calc(${topVertex.y}% - ${data?.headerOffset ?? 0}px)`,
				transform: "translate(-50%, -50%)",
			}
		: rotatedTop
			? {
					left: `${rotatedTop.x}%`,
					top: `${rotatedTop.y}%`,
					transform: "translate(-50%, -50%)",
				}
			: {
					top: 0,
					transform: `translateY(calc(-50% - ${data?.headerOffset ?? 0}px))`,
				};
	return (
		<div className="group relative h-full w-full">
			{/* The outline layer turns with the frame; handles, label, palette, and
				delete button stay upright on the axis-aligned box. */}
			{polygon ? (
				<div className="pointer-events-none absolute inset-0" style={rotatedStyle}>
					<svg
						className="absolute inset-0 h-full w-full overflow-visible"
						viewBox="0 0 100 100"
						preserveAspectRatio="none"
						aria-hidden="true"
					>
						<polygon
							points={polygon.map((point) => `${point.x},${point.y}`).join(" ")}
							fill={`${color}10`}
							stroke={color}
							strokeWidth={2}
							strokeLinejoin="round"
							vectorEffect="non-scaling-stroke"
						/>
					</svg>
				</div>
			) : (
				<div
					className="pointer-events-none absolute inset-0 rounded-2xl border-2"
					style={{
						borderColor: color,
						backgroundColor: `${color}10`,
						...rotatedStyle,
					}}
				/>
			)}
			{/* React Flow only marks a node draggable once its handles are
				measured (handleBounds). Frames have no real connection points, so
				declare one hidden handle purely to satisfy that measurement; the
				node is not connectable. */}
			<Handle
				type="source"
				position={Position.Top}
				isConnectable={false}
				style={{ visibility: "hidden", left: 0, top: 0, width: 1, height: 1 }}
			/>
			{/* Eight visible handles (4 corners + 4 edge midpoints) so the box
				can be resized from any side, not only the corners. NodeResizer
				only draws corner dots; its edge controls are 1px lines. */}
			{/* Resize handles live in the rotated layer so they stay on the outline
				corners after the frame is turned. */}
			{!data?.locked && rotation === 0 && (!!selected || !!data?.showResizer) && (
				<div className="absolute inset-0" aria-hidden>
					{RESIZE_HANDLE_POSITIONS.map((position) => (
						<NodeResizeControl
							key={position}
							position={position}
							minWidth={160}
							minHeight={100}
							style={{
								width: 12,
								height: 12,
								backgroundColor: "var(--background)",
								border: `2px solid ${color}`,
								borderRadius: 9999,
								boxShadow: "0 1px 2px rgba(0,0,0,0.15)",
							}}
						/>
					))}
				</div>
			)}
			{selected && data?.onDelete && (
				<button
					type="button"
					aria-label="Hapus segmen"
					title="Hapus segmen"
					className="absolute top-1 right-1 z-10 flex size-6 items-center justify-center rounded-md bg-background/80 text-destructive shadow-sm transition-colors hover:bg-destructive hover:text-destructive-foreground"
					onMouseDown={(event) => event.stopPropagation()}
					onClick={(event) => {
						// Keep React Flow from treating the click as a node
						// selection/drag gesture.
						event.stopPropagation();
						data.onDelete?.();
					}}
				>
					<Trash2 className="size-3.5" />
				</button>
			)}
			{/* Label chip straddles the top border; the diagnosis verdict sits
				inside the top-right so narrow frames can still show the full
				label without it being squeezed by the verdict badge. Double-click
				the label to rename it, and use the lock button to freeze the box. */}
			<div
				className={cn(
					"nodrag pointer-events-auto absolute max-w-[320px]",
					!topVertex && "left-1.5",
				)}
				style={labelStyle}
				onDoubleClick={(event) => event.stopPropagation()}
			>
				<div
					className="flex min-w-0 items-center gap-1 rounded-md px-1.5 py-0.5 shadow-sm"
					style={{ backgroundColor: color }}
				>
					{renaming ? (
						<input
							ref={(element) => element?.focus()}
							aria-label="Nama segmen"
							className="w-32 min-w-0 rounded border px-1 py-0.5 text-xs font-semibold text-foreground outline-none"
							value={draftLabel}
							onChange={(event) => setDraftLabel(event.target.value)}
							onBlur={commitRename}
							onKeyDown={(event) => {
								if (event.key === "Enter") commitRename();
								if (event.key === "Escape") setRenaming(false);
							}}
						/>
					) : (
						<span
							className={cn(
								"block min-w-0 truncate text-xs font-semibold text-white select-none",
								!readOnly && "cursor-text",
							)}
							title={readOnly ? label : `${label} (klik dua kali untuk ubah nama)`}
							onDoubleClick={() => {
								if (readOnly) return;
								setDraftLabel(label);
								setRenaming(true);
							}}
						>
							{label}
						</span>
					)}
					{!readOnly && data?.onToggleLock && (
						<button
							type="button"
							aria-label={data.locked ? `Buka kunci ${label}` : `Kunci ${label}`}
							title={
								data.locked
									? "Buka kunci — frame bisa dipindah"
									: "Kunci — frame tidak bisa dipindah"
							}
							aria-pressed={Boolean(data.locked)}
							className="flex size-4 shrink-0 cursor-pointer items-center justify-center rounded text-white/80 hover:bg-white/20 hover:text-white"
							onMouseDown={(event) => event.stopPropagation()}
							onClick={(event) => {
								event.stopPropagation();
								data.onToggleLock?.();
							}}
						>
							{data.locked ? (
								<Lock className="size-3" />
							) : (
								<Unlock className="size-3" />
							)}
						</button>
					)}
				</div>
			</div>
			{selected && !readOnly && (
				<div className="nodrag absolute bottom-1 left-1 z-10 flex max-w-[calc(100%-0.5rem)] flex-wrap items-center gap-1 rounded-full border bg-background/95 px-1.5 py-0.5 shadow-sm">
					{SEGMENT_COLOR_PALETTE.map((paletteColor) => (
						<button
							key={paletteColor}
							type="button"
							aria-label={`Warna segmen ${paletteColor}`}
							className={cn(
								"size-3 cursor-pointer rounded-full border transition-transform hover:scale-125",
								color.toLowerCase() === paletteColor.toLowerCase() && "scale-125",
							)}
							style={{ backgroundColor: paletteColor }}
							onMouseDown={(event) => event.stopPropagation()}
							onClick={(event) => {
								event.stopPropagation();
								if (id) onUpdateNodeData?.(id, { color: paletteColor });
							}}
						/>
					))}
				</div>
			)}
			{data?.verdict && (
				<div className="pointer-events-none absolute top-1.5 right-1.5">
					<span
						className={`rounded-full border bg-background/80 px-1.5 py-0.5 text-[10px] font-semibold ${VERDICT_STYLES[data.verdict.tone]}`}
						title={data.verdict.text}
					>
						{data.verdict.text}
					</span>
				</div>
			)}
		</div>
	);
}

export const SegmentFrameNode = memo(SegmentFrameNodeComponent);
