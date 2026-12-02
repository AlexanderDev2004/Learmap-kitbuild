import { type Node, type NodeProps, NodeResizer } from "@xyflow/react";
import { memo, useState } from "react";

import { SEGMENT_COLOR_PALETTE } from "@/features/goal-map/lib/map-segment-service";
import { cn } from "@/lib/utils";

import { useNodeContext } from "../lib/node-context";

type GroupNodeData = {
	label: string;
	color: string;
	/**
	 * Pen-drawn outline, stored as percentages (0-100) of the frame box by
	 * `toFramePolygon`. Absent on rectangular frames, which are rendered as a
	 * rounded box.
	 */
	points?: { x: number; y: number }[];
};

function FrameLabel({ id, label, textColor }: { id?: string; label: string; textColor: string }) {
	const { onUpdateNodeData } = useNodeContext();
	const [renaming, setRenaming] = useState(false);
	const [draftLabel, setDraftLabel] = useState(label);

	const commitRename = () => {
		const trimmed = draftLabel.trim();
		if (trimmed && trimmed !== label && id) {
			onUpdateNodeData?.(id, { label: trimmed });
		}
		setRenaming(false);
	};

	if (renaming) {
		return (
			<input
				ref={(el) => {
					el?.focus();
				}}
				className="nodrag w-32 rounded border px-1 py-0.5 text-xs font-semibold outline-none"
				style={{ color: textColor }}
				value={draftLabel}
				onChange={(e) => setDraftLabel(e.target.value)}
				onBlur={commitRename}
				onKeyDown={(e) => {
					if (e.key === "Enter") commitRename();
					if (e.key === "Escape") setRenaming(false);
				}}
			/>
		);
	}

	return (
		<span
			className="nodrag min-w-0 flex-1 cursor-text truncate text-xs font-semibold select-none"
			style={{ color: textColor }}
			title="Double click to rename"
			onDoubleClick={() => {
				setDraftLabel(label);
				setRenaming(true);
			}}
		>
			{label}
		</span>
	);
}

/**
 * Blueprint-style frame: a named, colored container that wraps concept nodes so
 * they can be moved, renamed, recolored, and resized together. Frames are
 * rectangles by default; a frame drawn with the Pen tool additionally carries a
 * polygon outline (`data.points`) and is rendered as that free-form shape.
 *
 * Rename with a double click on the label; recolor via the palette dots (hover
 * or selected); resize via the corner/edge handles that appear when selected.
 */
function GroupNodeComponent({ id, data, selected }: Partial<NodeProps<Node<GroupNodeData>>>) {
	const { readOnly, onUpdateNodeData } = useNodeContext();

	const color = data?.color ?? "#64748b";
	const label = data?.label ?? "Frame";
	const polygon = data?.points && data.points.length >= 3 ? data.points : null;
	const resizer = (
		<NodeResizer
			isVisible={!!selected && !readOnly}
			minWidth={160}
			minHeight={100}
			lineStyle={{ borderColor: color }}
			handleStyle={{
				backgroundColor: color,
				width: 8,
				height: 8,
				border: "none",
				borderRadius: 9999,
				// The polygon frame leaves its box transparent to clicks, so the
				// resize handles must opt back into pointer events.
				pointerEvents: "auto",
			}}
		/>
	);
	const palette = (
		<div
			className={cn(
				"nodrag absolute -top-4 right-2 flex items-center gap-1 rounded-full border border-border bg-background/95 px-1.5 py-0.5 shadow-sm transition-opacity",
				"pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100",
				selected && "pointer-events-auto opacity-100",
			)}
		>
			{SEGMENT_COLOR_PALETTE.map((paletteColor) => (
				<button
					key={paletteColor}
					type="button"
					aria-label={`Frame color ${paletteColor}`}
					className={cn(
						"size-3 cursor-pointer rounded-full border transition-transform hover:scale-125",
						color.toLowerCase() === paletteColor.toLowerCase() && "scale-125",
					)}
					style={{ backgroundColor: paletteColor }}
					onClick={() => id && onUpdateNodeData?.(id, { color: paletteColor })}
				/>
			))}
		</div>
	);

	if (polygon) {
		return (
			<div className="group pointer-events-none relative h-full w-full">
				{resizer}
				{/* preserveAspectRatio="none" + a 0-100 viewBox stretches the
					outline with the frame box, and the non-scaling stroke keeps the
					border a constant width at any frame size. */}
				<svg
					className="absolute inset-0 h-full w-full overflow-visible"
					viewBox="0 0 100 100"
					preserveAspectRatio="none"
					aria-hidden
				>
					<polygon
						className="pointer-events-auto"
						points={polygon.map((point) => `${point.x},${point.y}`).join(" ")}
						fill={`${color}14`}
						stroke={color}
						strokeWidth={selected ? 3 : 2}
						strokeLinejoin="round"
						vectorEffect="non-scaling-stroke"
					/>
				</svg>
				{selected &&
					polygon.map((point, index) => (
						<span
							// Vertex dots are decorative: they show where the outline
							// was drawn, without offering per-point editing.
							key={`${point.x}-${point.y}-${index}`}
							className="pointer-events-none absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white/80"
							style={{
								left: `${point.x}%`,
								top: `${point.y}%`,
								backgroundColor: color,
							}}
						/>
					))}
				<div className="pointer-events-auto absolute top-0 left-1.5 z-10 max-w-[320px] -translate-y-1/2">
					<div
						className="flex min-w-0 items-center gap-1 rounded-md px-1.5 py-0.5 shadow-sm"
						style={{ backgroundColor: color }}
					>
						<FrameLabel id={id} label={label} textColor="#fff" />
					</div>
				</div>
				{palette}
			</div>
		);
	}

	return (
		<div
			className={cn("group relative h-full w-full rounded-2xl border-2 transition-shadow")}
			style={{
				borderColor: color,
				backgroundColor: `${color}14`,
				boxShadow: selected ? `0 0 0 2px ${color}66` : undefined,
			}}
		>
			{resizer}
			<div className="flex items-center gap-1 px-2 pt-1">
				<FrameLabel id={id} label={label} textColor={color} />
			</div>
			{palette}
		</div>
	);
}

export const GroupNode = memo(GroupNodeComponent);
