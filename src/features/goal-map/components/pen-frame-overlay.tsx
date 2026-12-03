import { useReactFlow, useViewport } from "@xyflow/react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import type { FramePoint } from "@/features/goal-map/lib/frame-polygon";

export type PenFrameOverlayProps = {
	/** Called with the drawn outline in flow coordinates once the user confirms. */
	onComplete: (points: FramePoint[]) => void;
	onCancel: () => void;
};

/** Screen-px radius around the first point that closes the outline. */
const CLOSE_RADIUS = 12;
const MIN_POINTS = 3;
/** Two clicks closer than this are the two halves of a double click. */
const DUPLICATE_RADIUS = 4;
const ACCENT = "#2563eb";

/**
 * Free-form frame drawing. While the Pen tool is active this transparent layer
 * sits over the canvas: every click drops a vertex, the outline previews under
 * the cursor, and the shape closes on a double click, a click on its first
 * point, or Enter. Escape cancels.
 *
 * A closed outline is never committed immediately: the user must press OK,
 * which hands the points to the editor to become a segment. Cancel discards
 * the drawing and leaves Pen mode.
 *
 * Points are kept in flow coordinates, so the preview draws through the same
 * viewport transform as the canvas and stays aligned while the map is panned or
 * zoomed (the pointer layer itself still blocks panning while drawing).
 */
export function PenFrameOverlay({ onComplete, onCancel }: PenFrameOverlayProps) {
	const { screenToFlowPosition } = useReactFlow();
	const { x, y, zoom } = useViewport();
	const [points, setPoints] = useState<FramePoint[]>([]);
	const [cursor, setCursor] = useState<FramePoint | null>(null);
	const [closed, setClosed] = useState(false);

	const toFlow = useCallback(
		(event: { clientX: number; clientY: number }): FramePoint =>
			screenToFlowPosition({ x: event.clientX, y: event.clientY }),
		[screenToFlowPosition],
	);

	const finish = useCallback(() => {
		if (points.length < MIN_POINTS) return;
		setClosed(true);
		setCursor(null);
	}, [points.length]);

	const confirm = useCallback(() => {
		if (points.length < MIN_POINTS) return;
		onComplete(points);
	}, [points, onComplete]);

	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				event.preventDefault();
				onCancel();
			} else if (event.key === "Enter") {
				event.preventDefault();
				if (closed) {
					confirm();
				} else {
					finish();
				}
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [closed, confirm, finish, onCancel]);

	const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
		if (event.button !== 0 || closed) return;
		event.preventDefault();
		const point = toFlow(event);

		const first = points[0];
		if (
			first &&
			points.length >= MIN_POINTS &&
			Math.hypot(point.x - first.x, point.y - first.y) * zoom <= CLOSE_RADIUS
		) {
			finish();
			return;
		}

		const last = points[points.length - 1];
		if (last && Math.hypot(point.x - last.x, point.y - last.y) * zoom < DUPLICATE_RADIUS) {
			// The first click of a double click already placed this vertex.
			return;
		}

		setPoints((previous) => [...previous, point]);
	};

	const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
		if (closed) return;
		setCursor(toFlow(event));
	};

	const handleDoubleClick = () => {
		if (!closed) finish();
	};

	const outline = points.map((point) => `${point.x},${point.y}`).join(" ");
	const first = points[0];
	const last = points[points.length - 1];
	const canClose = points.length >= MIN_POINTS;
	const stopCanvasGesture = (event: ReactPointerEvent<HTMLDivElement>) => {
		event.stopPropagation();
	};

	return (
		<div
			className="absolute inset-0 z-[5] cursor-crosshair touch-none"
			role="application"
			aria-label="Frame drawing canvas"
			onPointerDown={handlePointerDown}
			onPointerMove={handlePointerMove}
			onPointerLeave={() => setCursor(null)}
			onDoubleClick={handleDoubleClick}
		>
			<svg className="h-full w-full">
				<g transform={`translate(${x} ${y}) scale(${zoom})`}>
					{points.length > 1 && (
						<polygon
							points={outline}
							fill={`${ACCENT}12`}
							stroke={ACCENT}
							strokeWidth={2 / zoom}
							strokeLinejoin="round"
						/>
					)}
					{last && cursor && !closed && (
						<line
							x1={last.x}
							y1={last.y}
							x2={cursor.x}
							y2={cursor.y}
							stroke={ACCENT}
							strokeWidth={1.5 / zoom}
							strokeDasharray={`${5 / zoom} ${4 / zoom}`}
						/>
					)}
					{canClose && cursor && first && !closed && (
						<line
							x1={cursor.x}
							y1={cursor.y}
							x2={first.x}
							y2={first.y}
							stroke={ACCENT}
							strokeWidth={1.5 / zoom}
							strokeDasharray={`${5 / zoom} ${4 / zoom}`}
							opacity={0.5}
						/>
					)}
					{points.map((point, index) => (
						<circle
							key={`${point.x}-${point.y}-${index}`}
							cx={point.x}
							cy={point.y}
							r={(index === 0 && canClose ? 6 : 4) / zoom}
							fill={ACCENT}
							stroke="#fff"
							strokeWidth={1.5 / zoom}
						/>
					))}
				</g>
			</svg>

			<div
				className="absolute top-16 left-3 flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-2 rounded-lg border bg-background/95 px-3 py-1.5 text-xs shadow-lg"
				onPointerDown={stopCanvasGesture}
				onDoubleClick={(event) => event.stopPropagation()}
			>
				<span className="text-center">
					<span className="font-medium">
						{closed
							? "Frame siap disimpan"
							: points.length < MIN_POINTS
								? `Klik untuk menambah titik (minimal ${MIN_POINTS})`
								: "Tutup dengan klik titik pertama/Enter, atau tekan OK"}
					</span>
					<span className="text-muted-foreground">
						{" "}
						· {points.length} titik · Esc untuk batal
					</span>
				</span>
				<Button
					size="sm"
					className="h-7 px-3 text-xs"
					onClick={confirm}
					disabled={!canClose}
				>
					OK
				</Button>
				<Button size="sm" variant="outline" className="h-7 px-3 text-xs" onClick={onCancel}>
					Cancel
				</Button>
			</div>
		</div>
	);
}
