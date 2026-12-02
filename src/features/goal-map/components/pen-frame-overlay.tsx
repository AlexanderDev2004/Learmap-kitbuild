import { useReactFlow, useViewport } from "@xyflow/react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { useCallback, useEffect, useState } from "react";

import type { FramePoint } from "@/features/goal-map/lib/frame-polygon";

export type PenFrameOverlayProps = {
	/** Called with the drawn outline in flow coordinates once the pen closes. */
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
 * Points are kept in flow coordinates, so the preview draws through the same
 * viewport transform as the canvas and stays aligned while the map is panned or
 * zoomed (the pointer layer itself still blocks panning while drawing).
 */
export function PenFrameOverlay({ onComplete, onCancel }: PenFrameOverlayProps) {
	const { screenToFlowPosition } = useReactFlow();
	const { x, y, zoom } = useViewport();
	const [points, setPoints] = useState<FramePoint[]>([]);
	const [cursor, setCursor] = useState<FramePoint | null>(null);

	const toFlow = useCallback(
		(event: { clientX: number; clientY: number }): FramePoint =>
			screenToFlowPosition({ x: event.clientX, y: event.clientY }),
		[screenToFlowPosition],
	);

	const finish = useCallback(() => {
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
				finish();
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [finish, onCancel]);

	const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
		if (event.button !== 0) return;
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
		setCursor(toFlow(event));
	};

	const handleDoubleClick = () => finish();

	const outline = points.map((point) => `${point.x},${point.y}`).join(" ");
	const first = points[0];
	const last = points[points.length - 1];
	const canClose = points.length >= MIN_POINTS;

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
					{last && cursor && (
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
					{canClose && cursor && first && (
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

			<div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-lg border bg-background/95 px-3 py-1.5 text-center text-xs shadow-lg">
				<span className="font-medium">
					{points.length < MIN_POINTS
						? `Klik untuk menambah titik (minimal ${MIN_POINTS})`
						: "Klik titik pertama atau Enter untuk menutup frame"}
				</span>
				<span className="text-muted-foreground">
					{" "}
					· {points.length} titik · Esc untuk batal
				</span>
			</div>
		</div>
	);
}
