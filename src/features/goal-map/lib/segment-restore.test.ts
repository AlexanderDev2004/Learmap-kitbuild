import { describe, expect, it } from "vite-plus/test";

import type { MapSegmentOutput } from "./map-segment-service";
import { planSegmentRestore } from "./segment-restore";

function segment(overrides: Partial<MapSegmentOutput> & { id: string }): MapSegmentOutput {
	return {
		goalMapId: "map-1",
		configId: "config-1",
		parentId: null,
		name: overrides.id,
		orderIndex: 0,
		color: "#2563eb",
		nodeIds: [],
		frameBounds: null,
		framePolygon: null,
		locked: false,
		rotation: 0,
		...overrides,
	};
}

describe("planSegmentRestore", () => {
	it("restores a moved frame and leaves unchanged segments alone", () => {
		const moved = segment({ id: "a", frameBounds: { x: 10, y: 20, w: 100, h: 80 } });
		const untouched = segment({ id: "b", name: "B" });
		const plan = planSegmentRestore(
			[moved, untouched],
			[
				segment({ id: "a", frameBounds: { x: 0, y: 0, w: 100, h: 80 } }),
				segment({ id: "b", name: "B" }),
			],
		);

		expect(plan.removeIds).toEqual([]);
		expect(plan.updates).toHaveLength(1);
		expect(plan.updates[0]).toMatchObject({
			id: "a",
			configId: "config-1",
			frameBounds: { x: 0, y: 0, w: 100, h: 80 },
		});
	});

	it("removes segments that did not exist in the snapshot (undo of a create)", () => {
		const plan = planSegmentRestore(
			[segment({ id: "a" }), segment({ id: "new" })],
			[segment({ id: "a" })],
		);
		expect(plan.removeIds).toEqual(["new"]);
		expect(plan.updates).toEqual([]);
	});

	it("skips segments deleted after the snapshot instead of resurrecting them", () => {
		const plan = planSegmentRestore([], [segment({ id: "gone" })]);
		expect(plan.removeIds).toEqual([]);
		expect(plan.updates).toEqual([]);
	});

	it("compares direct membership so a parent does not claim its child's concepts", () => {
		// The parent's effective membership includes the child's concept, but its
		// own record is empty; restoring must not write the child's concept.
		const parentNow = segment({ id: "parent", nodeIds: ["own", "child-only"] });
		const childNow = segment({
			id: "child",
			parentId: "parent",
			nodeIds: ["child-only", "extra"],
		});
		const parentWanted = segment({ id: "parent", nodeIds: ["own", "child-only"] });
		const childWanted = segment({
			id: "child",
			parentId: "parent",
			nodeIds: ["child-only"],
		});

		const plan = planSegmentRestore([parentNow, childNow], [parentWanted, childWanted]);
		expect(plan.updates).toHaveLength(1);
		expect(plan.updates[0].id).toBe("child");
		expect(plan.updates[0].nodeIds).toEqual(["child-only"]);
	});

	it("restores order, lock, parent, name, and colour changes", () => {
		const now = segment({
			id: "a",
			name: "Baru",
			orderIndex: 3,
			parentId: "p",
			color: "#16a34a",
			locked: true,
		});
		const wanted = segment({
			id: "a",
			name: "Lama",
			orderIndex: 1,
			parentId: null,
			color: null,
			locked: false,
			rotation: 0,
		});
		const plan = planSegmentRestore([now], [wanted]);
		expect(plan.updates[0]).toMatchObject({
			id: "a",
			name: "Lama",
			orderIndex: 1,
			parentId: null,
			color: null,
			locked: false,
			rotation: 0,
		});
	});

	it("restores a frame rotation", () => {
		const plan = planSegmentRestore(
			[segment({ id: "a", rotation: 45 })],
			[segment({ id: "a", rotation: 0 })],
		);
		expect(plan.updates).toHaveLength(1);
		expect(plan.updates[0]).toMatchObject({ id: "a", rotation: 0 });
	});

	it("restores a pen-drawn outline", () => {
		const plan = planSegmentRestore(
			[
				segment({
					id: "a",
					frameBounds: { x: 0, y: 0, w: 100, h: 80 },
					framePolygon: [
						{ x: 0, y: 0 },
						{ x: 100, y: 0 },
						{ x: 50, y: 100 },
					],
				}),
			],
			[
				segment({
					id: "a",
					frameBounds: { x: 0, y: 0, w: 100, h: 80 },
					framePolygon: null,
				}),
			],
		);
		expect(plan.updates).toHaveLength(1);
		expect(plan.updates[0].framePolygon).toBeNull();
	});

	it("treats sub-pixel frame noise as unchanged", () => {
		const plan = planSegmentRestore(
			[segment({ id: "a", frameBounds: { x: 10, y: 10, w: 100, h: 80 } })],
			[segment({ id: "a", frameBounds: { x: 10.2, y: 9.9, w: 100.1, h: 80 } })],
		);
		expect(plan.updates).toEqual([]);
	});
});
