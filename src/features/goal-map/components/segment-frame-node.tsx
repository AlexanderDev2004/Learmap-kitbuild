import type { Node, NodeProps } from "@xyflow/react";
import { Handle, NodeResizer, Position } from "@xyflow/react";
import { Lock, Trash2 } from "lucide-react";
import { memo } from "react";

import type { FramePoint } from "@/features/goal-map/lib/frame-polygon";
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
	/** Optional diagnosis badge shown next to the label (Analyzer view). */
	verdict?: { text: string; tone: SegmentVerdictTone };
	/** Locked frames cannot be dragged, resized, or polygon-edited. */
	locked?: boolean;
	onDelete?: () => void;
};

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
	data,
	selected,
}: Partial<NodeProps<Node<SegmentFrameNodeData>>>) {
	const color = data?.color ?? "#64748b";
	const polygon = Array.isArray(data?.polygon) && data.polygon.length >= 3 ? data.polygon : null;
	const topVertex = polygon
		? polygon.reduce((highest, point) => (point.y < highest.y ? point : highest), polygon[0])
		: null;
	const labelStyle = topVertex
		? {
				left: `${topVertex.x}%`,
				top: `calc(${topVertex.y}% - ${data?.headerOffset ?? 0}px)`,
				transform: "translate(-50%, -50%)",
			}
		: {
				top: 0,
				transform: `translateY(calc(-50% - ${data?.headerOffset ?? 0}px))`,
			};
	return (
		<div
			className={cn("group relative h-full w-full", !polygon && "rounded-2xl border-2")}
			style={polygon ? undefined : { borderColor: color, backgroundColor: `${color}10` }}
		>
			{polygon && (
				<svg
					className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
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
			<NodeResizer
				isVisible={!data?.locked && (!!selected || !!data?.showResizer)}
				minWidth={160}
				minHeight={100}
				lineStyle={{ borderColor: polygon ? "transparent" : color }}
				handleStyle={{
					backgroundColor: color,
					width: 8,
					height: 8,
					border: "none",
					borderRadius: 9999,
				}}
			/>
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
				label without it being squeezed by the verdict badge. */}
			<div
				className={cn(
					"pointer-events-none absolute max-w-[320px]",
					!topVertex && "left-1.5",
				)}
				style={labelStyle}
			>
				<div
					className="flex min-w-0 items-center gap-1 rounded-md px-1.5 py-0.5 shadow-sm"
					style={{ backgroundColor: color }}
				>
					<span
						className="block min-w-0 truncate text-xs font-semibold text-white select-none"
						title={data?.label}
					>
						{data?.label ?? "Segmen"}
					</span>
					{data?.locked && (
						<Lock className="size-3 shrink-0 text-white" aria-label="Segmen terkunci" />
					)}
				</div>
			</div>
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
