import { describe, expect, it } from "vite-plus/test";

import {
	flowPointToFrame,
	framePointToFlow,
	isPointInPolygon,
	normalizeDegrees,
	rotatePointAround,
	toFramePolygon,
	type FramePoint,
} from "@/features/goal-map/lib/frame-polygon";

// Concave "L": the notch at the bottom-right is inside the bounding box but
// outside the outline, so a bounds-only check would wrongly report it inside.
const L_SHAPE: FramePoint[] = [
	{ x: 0, y: 0 },
	{ x: 60, y: 0 },
	{ x: 60, y: 20 },
	{ x: 20, y: 20 },
	{ x: 20, y: 50 },
	{ x: 0, y: 50 },
];

describe("isPointInPolygon", () => {
	it("accepts points inside each arm of a concave outline", () => {
		expect(isPointInPolygon({ x: 10, y: 10 }, L_SHAPE)).toBe(true);
		expect(isPointInPolygon({ x: 50, y: 10 }, L_SHAPE)).toBe(true);
		expect(isPointInPolygon({ x: 10, y: 40 }, L_SHAPE)).toBe(true);
	});

	it("rejects points in the notch and outside the bounds", () => {
		expect(isPointInPolygon({ x: 40, y: 40 }, L_SHAPE)).toBe(false);
		expect(isPointInPolygon({ x: 59, y: 21 }, L_SHAPE)).toBe(false);
		expect(isPointInPolygon({ x: -5, y: 10 }, L_SHAPE)).toBe(false);
		expect(isPointInPolygon({ x: 70, y: 10 }, L_SHAPE)).toBe(false);
	});

	it("counts edges and vertices as inside", () => {
		expect(isPointInPolygon({ x: 30, y: 0 }, L_SHAPE)).toBe(true);
		expect(isPointInPolygon({ x: 20, y: 30 }, L_SHAPE)).toBe(true);
		expect(isPointInPolygon({ x: 20, y: 20 }, L_SHAPE)).toBe(true);
	});

	it("handles a horizontal edge passing through the test point's row", () => {
		const triangle: FramePoint[] = [
			{ x: 0, y: 0 },
			{ x: 100, y: 0 },
			{ x: 0, y: 80 },
		];
		expect(isPointInPolygon({ x: 10, y: 0 }, triangle)).toBe(true);
		expect(isPointInPolygon({ x: 25, y: 10 }, triangle)).toBe(true);
		// The hypotenuse runs from (100,0) to (0,80): at x=75 the edge sits at
		// y=20, so a point at y=30 is outside even though it is inside the box.
		expect(isPointInPolygon({ x: 75, y: 30 }, triangle)).toBe(false);
	});

	it("needs at least three points", () => {
		expect(isPointInPolygon({ x: 0, y: 0 }, [{ x: 0, y: 0 }])).toBe(false);
	});
});

describe("frame point conversions", () => {
	const box = { x: 100, y: 50, w: 200, h: 100 };

	it("converts percentages to flow coordinates", () => {
		expect(framePointToFlow({ x: 25, y: 60 }, box)).toEqual({ x: 150, y: 110 });
	});

	it("round-trips a point inside the box", () => {
		expect(flowPointToFrame({ x: 150, y: 110 }, box)).toEqual({ x: 25, y: 60 });
	});

	it("allows vertices outside the box", () => {
		expect(flowPointToFrame({ x: 50, y: 0 }, box)).toEqual({ x: -25, y: -50 });
		expect(flowPointToFrame({ x: 400, y: 250 }, box)).toEqual({ x: 150, y: 200 });
	});
});

describe("rotatePointAround", () => {
	const center = { x: 200, y: 150 };

	it("turns a point 90° clockwise around the centre", () => {
		// Straight above the centre swings to its right.
		const rotated = rotatePointAround({ x: 200, y: 50 }, center, 90);
		expect(rotated.x).toBeCloseTo(300, 5);
		expect(rotated.y).toBeCloseTo(150, 5);
	});

	it("returns to the original point after a full turn", () => {
		const once = rotatePointAround({ x: 260, y: 110 }, center, 360);
		expect(once.x).toBeCloseTo(260, 5);
		expect(once.y).toBeCloseTo(110, 5);
	});

	it("round-trips with the opposite angle", () => {
		const forward = rotatePointAround({ x: 260, y: 110 }, center, 35);
		const back = rotatePointAround(forward, center, -35);
		expect(back.x).toBeCloseTo(260, 5);
		expect(back.y).toBeCloseTo(110, 5);
	});
});

describe("normalizeDegrees", () => {
	it("keeps angles in (-180, 180]", () => {
		expect(normalizeDegrees(0)).toBe(0);
		expect(normalizeDegrees(90)).toBe(90);
		expect(normalizeDegrees(180)).toBe(180);
		expect(normalizeDegrees(270)).toBe(-90);
		expect(normalizeDegrees(-270)).toBe(90);
		expect(normalizeDegrees(360)).toBe(0);
		expect(normalizeDegrees(725)).toBe(5);
	});
});

describe("toFramePolygon", () => {
	it("fits a padded box and stores the outline as percentages", () => {
		const outline: FramePoint[] = [
			{ x: 10, y: 20 },
			{ x: 110, y: 20 },
			{ x: 110, y: 70 },
			{ x: 30, y: 100 },
		];
		expect(toFramePolygon(outline, 10)).toEqual({
			x: 0,
			y: 10,
			width: 120,
			height: 100,
			points: [
				{ x: 8.33, y: 10 },
				{ x: 91.67, y: 10 },
				{ x: 91.67, y: 60 },
				{ x: 25, y: 90 },
			],
		});
	});

	it("uses the tight bounds when no padding is given", () => {
		expect(
			toFramePolygon([
				{ x: 10, y: 10 },
				{ x: 30, y: 10 },
				{ x: 10, y: 30 },
			]),
		).toEqual({
			x: 10,
			y: 10,
			width: 20,
			height: 20,
			points: [
				{ x: 0, y: 0 },
				{ x: 100, y: 0 },
				{ x: 0, y: 100 },
			],
		});
	});

	it("drops a closing click on the first point and repeated clicks", () => {
		expect(
			toFramePolygon([
				{ x: 0, y: 0 },
				{ x: 50, y: 0 },
				{ x: 50, y: 0 },
				{ x: 0, y: 50 },
				{ x: 0, y: 0 },
			]),
		).toEqual({
			x: 0,
			y: 0,
			width: 50,
			height: 50,
			points: [
				{ x: 0, y: 0 },
				{ x: 100, y: 0 },
				{ x: 0, y: 100 },
			],
		});
	});

	it("rejects outlines that cannot be framed", () => {
		expect(
			toFramePolygon(
				[
					{ x: 0, y: 0 },
					{ x: 10, y: 10 },
				],
				10,
			),
		).toBeNull();
		expect(
			toFramePolygon(
				[
					{ x: 0, y: 0 },
					{ x: 10, y: 10 },
					{ x: 20, y: 20 },
				],
				10,
			),
		).toBeNull();
	});
});
