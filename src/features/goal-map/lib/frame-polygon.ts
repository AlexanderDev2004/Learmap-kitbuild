/**
 * Free-form (pen) frames: geometry helpers for frames drawn point by point
 * instead of wrapped around a selection.
 *
 * A drawn outline lives in flow coordinates while the user places points. Once
 * the pen closes, the outline is stored on the frame node as a tight box plus
 * the same points expressed as percentages (0-100) of that box, so the polygon
 * stretches with the frame when it is resized.
 */

export type FramePoint = { x: number; y: number };

/** Frame box in flow coordinates, matching `FrameBounds`. */
export type FrameBox = { x: number; y: number; w: number; h: number };

export type FramePolygon = {
	/** Top-left corner of the frame box, in flow coordinates. */
	x: number;
	y: number;
	width: number;
	height: number;
	/** The outline as percentages (0-100) of the frame box. */
	points: FramePoint[];
};

const EPSILON = 1e-6;

function isSamePoint(a: FramePoint, b: FramePoint): boolean {
	return Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1;
}

function isPointOnSegment(point: FramePoint, a: FramePoint, b: FramePoint): boolean {
	const cross = (b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x);
	const scale = Math.max(1, Math.abs(b.x - a.x) + Math.abs(b.y - a.y));
	if (Math.abs(cross) > EPSILON * scale) return false;
	return (
		point.x >= Math.min(a.x, b.x) - EPSILON &&
		point.x <= Math.max(a.x, b.x) + EPSILON &&
		point.y >= Math.min(a.y, b.y) - EPSILON &&
		point.y <= Math.max(a.y, b.y) + EPSILON
	);
}

/**
 * Ray casting: a horizontal ray from the point crosses the polygon an odd
 * number of times when the point is inside. Points that sit exactly on an edge
 * count as inside so nodes touching the outline belong to the frame.
 */
export function isPointInPolygon(point: FramePoint, polygon: readonly FramePoint[]): boolean {
	if (polygon.length < 3) return false;

	for (let i = 0; i < polygon.length; i++) {
		const a = polygon[i];
		const b = polygon[(i + 1) % polygon.length];
		if (isPointOnSegment(point, a, b)) return true;
	}

	let inside = false;
	for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
		const a = polygon[i];
		const b = polygon[j];
		const crossesRay = a.y > point.y !== b.y > point.y;
		if (!crossesRay) continue;
		const crossX = ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x;
		if (point.x < crossX) inside = !inside;
	}
	return inside;
}

function roundPercent(value: number): number {
	return Math.round(value * 100) / 100;
}

/** Convert a percentage vertex to flow coordinates for the frame box. */
export function framePointToFlow(point: FramePoint, box: FrameBox): FramePoint {
	return {
		x: box.x + (point.x / 100) * box.w,
		y: box.y + (point.y / 100) * box.h,
	};
}

/**
 * Convert a flow point to percentages of the frame box. Points outside the
 * box are allowed — a vertex can be dragged anywhere and the box is refitted
 * when the edit is committed.
 */
export function flowPointToFrame(point: FramePoint, box: FrameBox): FramePoint {
	const ratio = (value: number, start: number, span: number) =>
		span === 0 ? 0 : ((value - start) / span) * 100;
	return {
		x: roundPercent(ratio(point.x, box.x, box.w)),
		y: roundPercent(ratio(point.y, box.y, box.h)),
	};
}

/**
 * Rotate a flow point around a centre by `degrees` (clockwise in screen space,
 * where y grows downward). Used by the frame rotation handle and the polygon
 * vertex editor so handles follow the turned frame.
 */
export function rotatePointAround(
	point: FramePoint,
	center: FramePoint,
	degrees: number,
): FramePoint {
	const radians = (degrees * Math.PI) / 180;
	const cos = Math.cos(radians);
	const sin = Math.sin(radians);
	const dx = point.x - center.x;
	const dy = point.y - center.y;
	return {
		x: center.x + dx * cos - dy * sin,
		y: center.y + dx * sin + dy * cos,
	};
}

/** Keep an angle in (-180, 180] so stored rotations stay small. */
export function normalizeDegrees(degrees: number): number {
	let normalized = degrees % 360;
	if (normalized > 180) normalized -= 360;
	if (normalized <= -180) normalized += 360;
	return Math.round(normalized * 10) / 10;
}

/** Shoelace area; a flat outline (all points on one line) has zero area. */
function polygonArea(points: readonly FramePoint[]): number {
	let twiceArea = 0;
	for (let i = 0; i < points.length; i++) {
		const a = points[i];
		const b = points[(i + 1) % points.length];
		twiceArea += a.x * b.y - b.x * a.y;
	}
	return Math.abs(twiceArea) / 2;
}

/**
 * Build the persisted frame box from the outline the user drew. Consecutive
 * duplicate points (a double click, or closing the shape on its first point)
 * are dropped; fewer than three distinct points or a flat outline yields null.
 *
 * `padding` grows the box around the outline so member nodes near the edge do
 * not overhang the frame.
 */
export function toFramePolygon(drawn: readonly FramePoint[], padding = 0): FramePolygon | null {
	const points: FramePoint[] = [];
	for (const point of drawn) {
		const previous = points[points.length - 1];
		if (previous && isSamePoint(previous, point)) continue;
		points.push(point);
	}
	while (points.length > 1 && isSamePoint(points[0], points[points.length - 1])) {
		points.pop();
	}
	if (points.length < 3) return null;

	const xs = points.map((point) => point.x);
	const ys = points.map((point) => point.y);
	// A flat outline (all points on one line, at any angle) has no area to
	// frame.
	if (polygonArea(points) <= EPSILON) return null;

	const minX = Math.min(...xs) - padding;
	const minY = Math.min(...ys) - padding;
	const width = Math.max(...xs) + padding - minX;
	const height = Math.max(...ys) + padding - minY;

	return {
		x: minX,
		y: minY,
		width,
		height,
		points: points.map((point) => ({
			x: roundPercent(((point.x - minX) / width) * 100),
			y: roundPercent(((point.y - minY) / height) * 100),
		})),
	};
}
