import { useReactFlow, useViewport } from "@xyflow/react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { useCallback, useMemo, useRef, useState } from "react";

import {
	flowPointToFrame,
	framePointToFlow,
	rotatePointAround,
	type FramePoint,
} from "@/features/goal-map/lib/frame-polygon";
import type { FrameBounds } from "@/features/goal-map/lib/segment-draft";
import { cn } from "@/lib/utils";

type SegmentPolygonEditorProps = {
	/** Outline as percentages (0-100) of `bounds`; may extend outside it. */
	points: readonly FramePoint[];
	bounds: FrameBounds;
	/** Rotation of the frame in degrees; vertex handles follow it. */
	rotation?: number;
	color: string;
	label?: string;
	/** Called continuously while a vertex is dragged. */
	onChange: (points: FramePoint[]) => void;
	/** Called once the drag ends so the editor can refit the box and persist. */
	onCommit: (points: FramePoint[]) => void;
};

/**
 * Draggable vertex handles for a Pen-drawn segment outline. Rendered above the
 * canvas so every point stays grabbable even when concept nodes cover the
 * frame. Each vertex can move anywhere in flow space; the editor refits the
 * frame box around the committed outline.
 */
export function SegmentPolygonEditor({
	points,
	bounds,
	rotation = 0,
	color,
	label,
	onChange,
	onCommit,
}: SegmentPolygonEditorProps) {
	const { screenToFlowPosition } = useReactFlow();
	const { x, y, zoom } = useViewport();
	const pointsRef = useRef<readonly FramePoint[]>(points);
	pointsRef.current = points;
	const dragIndexRef = useRef<number | null>(null);
	const [dragIndex, setDragIndex] = useState<number | null>(null);

	const updateVertex = useCallback(
		(index: number, clientX: number, clientY: number) => {
			const flow = screenToFlowPosition({ x: clientX, y: clientY });
			// The outline is drawn rotated around the box centre, so undo the
			// rotation before converting back to frame percentages.
			const center = {
				x: bounds.x + bounds.w / 2,
				y: bounds.y + bounds.h / 2,
			};
			const nextPoint = flowPointToFrame(rotatePointAround(flow, center, -rotation), bounds);
			const next = pointsRef.current.map((point, pointIndex) =>
				pointIndex === index ? nextPoint : point,
			);
			pointsRef.current = next;
			onChange(next);
		},
		[bounds, onChange, rotation, screenToFlowPosition],
	);

	const startDrag = (index: number) => (event: ReactPointerEvent<HTMLButtonElement>) => {
		if (event.button !== 0 || dragIndexRef.current !== null) return;
		event.preventDefault();
		event.stopPropagation();
		event.currentTarget.setPointerCapture(event.pointerId);
		dragIndexRef.current = index;
		setDragIndex(index);
	};

	const moveDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
		const index = dragIndexRef.current;
		if (index === null) return;
		event.preventDefault();
		event.stopPropagation();
		updateVertex(index, event.clientX, event.clientY);
	};

	const endDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
		const index = dragIndexRef.current;
		if (index === null) return;
		event.preventDefault();
		event.stopPropagation();
		if (event.type === "pointerup") {
			// Apply the release position too, in case no move fired there.
			updateVertex(index, event.clientX, event.clientY);
		}
		if (event.currentTarget.hasPointerCapture(event.pointerId)) {
			event.currentTarget.releasePointerCapture(event.pointerId);
		}
		dragIndexRef.current = null;
		setDragIndex(null);
		onCommit([...pointsRef.current]);
	};

	const screenPoints = useMemo(() => {
		const center = {
			x: bounds.x + bounds.w / 2,
			y: bounds.y + bounds.h / 2,
		};
		return points.map((point) => {
			const flow = rotatePointAround(framePointToFlow(point, bounds), center, rotation);
			return { x: flow.x * zoom + x, y: flow.y * zoom + y };
		});
	}, [bounds, points, rotation, x, y, zoom]);

	return (
		<div
			className="pointer-events-none absolute inset-0 z-[6]"
			role="group"
			aria-label={label ? `Edit bentuk ${label}` : "Edit bentuk segmen"}
		>
			{screenPoints.map((point, index) => (
				<button
					// Vertices have no stable id; dragging replaces the point at
					// the same index, so the index is the identity.
					key={index}
					type="button"
					data-segment-polygon-handle={index}
					aria-label={`Titik ${index + 1}`}
					title="Geser titik untuk mengubah bentuk segmen"
					className={cn(
						"pointer-events-auto absolute flex size-3.5 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none items-center justify-center rounded-full border-2 border-white shadow-sm transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
						dragIndex === index && "scale-125 cursor-grabbing",
					)}
					style={{
						left: point.x,
						top: point.y,
						backgroundColor: color,
					}}
					onPointerDown={startDrag(index)}
					onPointerMove={moveDrag}
					onPointerUp={endDrag}
					onPointerCancel={endDrag}
					onClick={(event) => event.stopPropagation()}
				/>
			))}
		</div>
	);
}
