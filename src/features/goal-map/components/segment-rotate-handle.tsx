import { useReactFlow, useViewport } from "@xyflow/react";
import { RotateCw } from "lucide-react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { useRef, useState } from "react";

import { normalizeDegrees } from "@/features/goal-map/lib/frame-polygon";
import type { FrameBounds } from "@/features/goal-map/lib/segment-draft";
import { cn } from "@/lib/utils";

type SegmentRotateHandleProps = {
	bounds: FrameBounds;
	/** Current rotation of the frame in degrees (0 = upright). */
	rotation: number;
	color: string;
	label?: string;
	/** Called continuously while rotating, with the new angle in degrees. */
	onChange: (rotation: number) => void;
	/** Called once the drag ends so the editor can persist the angle. */
	onCommit: (rotation: number) => void;
};

/** Screen-px gap between the frame's top edge and the handle button. */
const HANDLE_OFFSET = 28;
/** Rotation step while Shift is held, in degrees. */
const SNAP_STEP = 15;

/**
 * Rotation handle for a selected segment frame. It floats above the frame's
 * top edge (following the current rotation); dragging it turns the frame around
 * its box centre, and Shift snaps to 15° steps. The angle is persisted on the
 * segment, so the box keeps its width and height while it turns.
 */
export function SegmentRotateHandle({
	bounds,
	rotation,
	color,
	label,
	onChange,
	onCommit,
}: SegmentRotateHandleProps) {
	const { screenToFlowPosition } = useReactFlow();
	const { x, y, zoom } = useViewport();
	const startRef = useRef<{ rotation: number; angle: number } | null>(null);
	const latestRef = useRef(rotation);
	latestRef.current = rotation;
	const [rotating, setRotating] = useState(false);

	const center = {
		x: bounds.x + bounds.w / 2,
		y: bounds.y + bounds.h / 2,
	};
	const screenCenter = {
		x: center.x * zoom + x,
		y: center.y * zoom + y,
	};
	// Distance from the centre to the handle along the frame's "up" axis.
	const reach = (bounds.h / 2) * zoom + HANDLE_OFFSET;
	const radians = (rotation * Math.PI) / 180;
	const handlePosition = {
		x: screenCenter.x + Math.sin(radians) * reach,
		y: screenCenter.y - Math.cos(radians) * reach,
	};

	const angleFor = (clientX: number, clientY: number, snap: boolean) => {
		const pointer = screenToFlowPosition({ x: clientX, y: clientY });
		const raw = (Math.atan2(pointer.y - center.y, pointer.x - center.x) * 180) / Math.PI + 90;
		if (!snap) return raw;
		return Math.round(raw / SNAP_STEP) * SNAP_STEP;
	};

	const startDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
		if (event.button !== 0) return;
		event.preventDefault();
		event.stopPropagation();
		event.currentTarget.setPointerCapture(event.pointerId);
		startRef.current = {
			rotation,
			angle: angleFor(event.clientX, event.clientY, false),
		};
		setRotating(true);
	};

	const moveDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
		const start = startRef.current;
		if (!start) return;
		event.preventDefault();
		event.stopPropagation();
		const angle = angleFor(event.clientX, event.clientY, event.shiftKey);
		onChange(normalizeDegrees(start.rotation + (angle - start.angle)));
	};

	const endDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
		const start = startRef.current;
		if (!start) return;
		event.preventDefault();
		event.stopPropagation();
		let finalRotation = latestRef.current;
		if (event.type === "pointerup") {
			const angle = angleFor(event.clientX, event.clientY, event.shiftKey);
			finalRotation = normalizeDegrees(start.rotation + (angle - start.angle));
		}
		if (event.currentTarget.hasPointerCapture(event.pointerId)) {
			event.currentTarget.releasePointerCapture(event.pointerId);
		}
		startRef.current = null;
		setRotating(false);
		onCommit(finalRotation);
	};

	return (
		<div
			className="pointer-events-none absolute inset-0 z-[7]"
			role="group"
			aria-label={label ? `Putar ${label}` : "Putar segmen"}
		>
			<div
				className="pointer-events-none absolute h-px origin-left"
				style={{
					left: screenCenter.x,
					top: screenCenter.y,
					width: reach,
					backgroundColor: color,
					transform: `rotate(${rotation - 90}deg)`,
				}}
				aria-hidden
			/>
			<button
				type="button"
				data-segment-rotate-handle
				aria-label={label ? `Putar ${label}` : "Putar segmen"}
				title="Geser untuk memutar (tahan Shift untuk kelipatan 15°)"
				className={cn(
					"nodrag pointer-events-auto absolute flex size-6 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none items-center justify-center rounded-full border-2 bg-background shadow-sm transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
					rotating && "scale-110 cursor-grabbing",
				)}
				style={{
					left: handlePosition.x,
					top: handlePosition.y,
					borderColor: color,
					color,
				}}
				onPointerDown={startDrag}
				onPointerMove={moveDrag}
				onPointerUp={endDrag}
				onPointerCancel={endDrag}
				onClick={(event) => event.stopPropagation()}
			>
				<RotateCw className="size-3.5" />
			</button>
		</div>
	);
}
