import { describe, expect, it } from "vite-plus/test";

import type { Edge, Node } from "@/features/learner-map/lib/comparator";

import { computeSegmentVerdicts } from "./segment-verdicts";

function concept(id: string, label: string): Node {
	return { id, type: "text", position: { x: 0, y: 0 }, data: { label } };
}

function connector(id: string, label: string): Node {
	return { id, type: "connector", position: { x: 0, y: 0 }, data: { label } };
}

// A -> B, A -> C, B -> D. Depth levels: {A}, {B, C}, {D}.
const goalNodes: Node[] = [
	concept("A", "A"),
	concept("B", "B"),
	concept("C", "C"),
	concept("D", "D"),
	connector("l1", "ke"),
	connector("l2", "ke"),
	connector("l3", "ke"),
];
const goalEdges: Edge[] = [
	{ id: "e1", source: "A", target: "l1" },
	{ id: "e2", source: "l1", target: "B" },
	{ id: "e3", source: "A", target: "l2" },
	{ id: "e4", source: "l2", target: "C" },
	{ id: "e5", source: "B", target: "l3" },
	{ id: "e6", source: "l3", target: "D" },
];

describe("computeSegmentVerdicts", () => {
	it("counts a proposition only at the first cumulative layer with both endpoints", () => {
		const verdicts = computeSegmentVerdicts(goalNodes, goalEdges, goalNodes, goalEdges, [
			// Deliberately out of array order: orderIndex must decide.
			{ id: "d3", orderIndex: 2, nodeIds: ["A", "B", "C", "D"] },
			{ id: "d1", orderIndex: 0, nodeIds: ["A"] },
			{ id: "d2", orderIndex: 1, nodeIds: ["A", "B", "C"] },
		]);

		expect(verdicts.get("d1")?.total).toBe(0);
		expect(verdicts.get("d2")?.correct).toBe(2);
		expect(verdicts.get("d2")?.total).toBe(2);
		// A->B and A->C were already counted at D2; only B->D is new here.
		expect(verdicts.get("d3")?.correct).toBe(1);
		expect(verdicts.get("d3")?.total).toBe(1);
	});

	it("keeps disjoint segments unchanged", () => {
		const verdicts = computeSegmentVerdicts(goalNodes, goalEdges, goalNodes, goalEdges, [
			{ id: "s1", orderIndex: 0, nodeIds: ["A", "B"] },
			{ id: "s2", orderIndex: 1, nodeIds: ["C", "D"] },
		]);

		expect(verdicts.get("s1")?.correct).toBe(1);
		expect(verdicts.get("s1")?.total).toBe(1);
		expect(verdicts.get("s2")?.total).toBe(0);
	});

	it("scores a nested child segment independently of its parent", () => {
		const verdicts = computeSegmentVerdicts(goalNodes, goalEdges, goalNodes, goalEdges, [
			// Effective membership: parent owns A,B,C plus its child's A,C.
			{ id: "parent", parentId: null, orderIndex: 0, nodeIds: ["A", "B", "C"] },
			{ id: "child", parentId: "parent", orderIndex: 1, nodeIds: ["A", "C"] },
		]);

		expect(verdicts.get("parent")?.correct).toBe(2);
		expect(verdicts.get("parent")?.total).toBe(2);
		expect(verdicts.get("child")?.correct).toBe(1);
		expect(verdicts.get("child")?.total).toBe(1);
		expect(verdicts.get("child")?.tone).toBe("correct");
	});
});
