import { useReactFlow, useViewport } from "@xyflow/react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { useRef, useState } from "react";

import { rotatePointAround } from "@/features/goal-map/lib/frame-polygon";
import type { FrameBounds } from "@/features/goal-map/lib/segment-draft";
import { cn } from "@/lib/utils";

type HandlePosition = { px: 0 | 0.5 | 1; py: 0 | 0.5 | 1; name: string };

const HANDLES: readonly HandlePosition[] = [
	{ px: 0, py: 0, name: "top left" },
	{ px: 0.5, py: 0, name: "top" },
	{ px: 1, py: 0, name: "top right" },
	{ px: 1, py: 0.5, name: "right" },
	{ px: 1, py: 1, name: "bottom right" },
	{ px: 0.5, py: 1, name: "bottom" },
	{ px: 0, py: 1, name: "bottom left" },
	{ px: 0, py: 0.5, name: "left" },
];

const MIN_WIDTH = 160;
const MIN_HEIGHT = 100;

type SegmentFrameResizerProps = {
	bounds: FrameBounds;
	/** Rotation of the frame in degrees; handles sit on the turned outline. */
	rotation: number;
	color: string;
	label?: string;
	/** Called continuously while a handle is dragged. */
	onChange: (bounds: FrameBounds) => void;
	/** Called once the drag ends so the editor can persist the box. */
	onCommit: (bounds: FrameBounds) => void;
};

/**
 * Resize handles for a rotated segment frame. React Flow's NodeResizeControl
 * works in screen axes, so on a turned frame it would drag the wrong side;
 * this overlay converts pointer movement into the frame's own axes and keeps
 * the opposite anchor fixed on screen.
 */
export function SegmentFrameResizer({
	bounds,
	rotation,
	color,
	label,
	onChange,
	onCommit,
}: SegmentFrameResizerProps) {
	const { screenToFlowPosition } = useReactFlow();
	const { x, y, zoom } = useViewport();
	const boundsRef = useRef(bounds);
	boundsRef.current = bounds;
	const dragRef = useRef<{
		handle: HandlePosition;
		startBounds: FrameBounds;
		startPointer: { x: number; y: number };
		anchor: { x: number; y: number };
	} | null>(null);
	const [activeHandle, setActiveHandle] = useState<string | null>(null);

	const center = { x: bounds.x + bounds.w / 2, y: bounds.y + bounds.h / 2 };

	const toScreen = (flow: { x: number; y: number }) => ({
		x: flow.x * zoom + x,
		y: flow.y * zoom + y,
	});

	const handleScreen = (handle: HandlePosition) => {
		const local = {
			x: bounds.x + handle.px * bounds.w,
			y: bounds.y + handle.py * bounds.h,
		};
		return toScreen(rotatePointAround(local, center, rotation));
	};

	const startDrag = (handle: HandlePosition) => (event: ReactPointerEvent<HTMLButtonElement>) => {
		if (event.button !== 0) return;
		event.preventDefault();
		event.stopPropagation();
		event.currentTarget.setPointerCapture(event.pointerId);
		const start = boundsRef.current;
		const startCenter = { x: start.x + start.w / 2, y: start.y + start.h / 2 };
		// The opposite corner/edge stays put while this one moves.
		const anchorLocal = {
			x: start.x + (1 - handle.px) * start.w,
			y: start.y + (1 - handle.py) * start.h,
		};
		dragRef.current = {
			handle,
			startBounds: start,
			startPointer: screenToFlowPosition({ x: event.clientX, y: event.clientY }),
			anchor: rotatePointAround(anchorLocal, startCenter, rotation),
		};
		setActiveHandle(handle.name);
	};

	const moveDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
		const drag = dragRef.current;
		if (!drag) return;
		event.preventDefault();
		event.stopPropagation();
		const pointer = screenToFlowPosition({ x: event.clientX, y: event.clientY });
		const screenDelta = {
			x: pointer.x - drag.startPointer.x,
			y: pointer.y - drag.startPointer.y,
		};
		// Undo the frame rotation so deltas act along the frame's own edges.
		const localDelta = rotatePointAround(screenDelta, { x: 0, y: 0 }, -rotation);
		const { handle, startBounds } = drag;
		let w = startBounds.w;
		let h = startBounds.h;
		if (handle.px === 1) w = startBounds.w + localDelta.x;
		else if (handle.px === 0) w = startBounds.w - localDelta.x;
		if (handle.py === 1) h = startBounds.h + localDelta.y;
		else if (handle.py === 0) h = startBounds.h - localDelta.y;
		w = Math.max(MIN_WIDTH, w);
		h = Math.max(MIN_HEIGHT, h);

		// Place the box so the rotated anchor stays where it started.
		const anchorOffset = rotatePointAround(
			{
				x: (1 - handle.px - 0.5) * w,
				y: (1 - handle.py - 0.5) * h,
			},
			{ x: 0, y: 0 },
			rotation,
		);
		const nextCenter = {
			x: drag.anchor.x - anchorOffset.x,
			y: drag.anchor.y - anchorOffset.y,
		};
		onChange({
			x: nextCenter.x - w / 2,
			y: nextCenter.y - h / 2,
			w,
			h,
		});
	};

	const endDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
		if (!dragRef.current) return;
		event.preventDefault();
		event.stopPropagation();
		if (event.currentTarget.hasPointerCapture(event.pointerId)) {
			event.currentTarget.releasePointerCapture(event.pointerId);
		}
		dragRef.current = null;
		setActiveHandle(null);
		onCommit(boundsRef.current);
	};

	return (
		<div
			className="pointer-events-none absolute inset-0 z-[8]"
			role="group"
			aria-label={label ? `Ubah ukuran ${label}` : "Ubah ukuran segmen"}
		>
			{HANDLES.map((handle) => {
				const point = handleScreen(handle);
				const active = activeHandle === handle.name;
				return (
					<button
						key={handle.name}
						type="button"
						aria-label={`Ubah ukuran ${handle.name}`}
						className={cn(
							"nodrag pointer-events-auto absolute size-3 -translate-x-1/2 -translate-y-1/2 touch-none rounded-full border-2 bg-background shadow-sm transition-transform",
							active && "scale-125",
						)}
						style={{
							left: point.x,
							top: point.y,
							borderColor: color,
							cursor:
								handle.px === 0.5
									? "ns-resize"
									: handle.py === 0.5
										? "ew-resize"
										: "nwse-resize",
						}}
						onPointerDown={startDrag(handle)}
						onPointerMove={moveDrag}
						onPointerUp={endDrag}
						onPointerCancel={endDrag}
						onClick={(event) => event.stopPropagation()}
					/>
				);
			})}
		</div>
	);
}
