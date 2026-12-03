import { describe, expect, it } from "vite-plus/test";

import {
	absoluteNodePosition,
	buildConnectorEndpoints,
	computeAutoLinkIds,
	frameBoundsForNodes,
	nodeSize,
	resolveLinkIds,
} from "@/features/goal-map/lib/segment-draft";

const nodes = [
	{ id: "A", type: "text", position: { x: 100, y: 50 }, measured: { width: 100, height: 40 } },
	{ id: "B", type: "text", position: { x: 300, y: 200 }, measured: { width: 80, height: 30 } },
	{ id: "C", type: "text", position: { x: 500, y: 200 } },
	{ id: "c1", type: "connector", position: { x: 200, y: 100 } },
	{ id: "c2", type: "connector", position: { x: 400, y: 100 } },
	{ id: "lonely", type: "connector", position: { x: 700, y: 100 } },
];

describe("buildConnectorEndpoints", () => {
	it("maps both sides of a connector and ignores unconnected connectors", () => {
		const endpoints = buildConnectorEndpoints(nodes, [
			{ source: "A", target: "c1" },
			{ source: "c1", target: "B" },
			{ source: "c2", target: "C" },
		]);
		expect(endpoints.get("c1")).toEqual(["A", "B"]);
		expect(endpoints.get("c2")).toEqual(["C"]);
		expect(endpoints.has("lonely")).toBe(false);
	});
});

describe("computeAutoLinkIds", () => {
	it("includes a connector only when every endpoint concept is selected", () => {
		const endpoints = buildConnectorEndpoints(nodes, [
			{ source: "A", target: "c1" },
			{ source: "c1", target: "B" },
			{ source: "B", target: "c2" },
			{ source: "c2", target: "C" },
		]);
		expect([...computeAutoLinkIds(["A", "B"], endpoints)]).toEqual(["c1"]);
		expect([...computeAutoLinkIds(["A", "B", "C"], endpoints)]).toEqual(["c1", "c2"]);
		expect([...computeAutoLinkIds(["A"], endpoints)]).toEqual([]);
	});
});

describe("resolveLinkIds", () => {
	it("lets explicit choices add or remove a link after auto selection", () => {
		const auto = new Set(["c1", "c2"]);
		expect([...resolveLinkIds(auto, { c1: false, c2: true })]).toEqual(["c2"]);
		expect([...resolveLinkIds(auto, { c2: false, lonely: true })]).toEqual(["c1", "lonely"]);
	});
});

describe("frameBoundsForNodes", () => {
	it("pads the box around all selected nodes and adds header room", () => {
		expect(frameBoundsForNodes(["A", "B"], nodes, 10, 20)).toEqual({
			x: 90,
			y: 40,
			w: 300,
			h: 220,
		});
	});

	it("resolves a child position through its parent frame", () => {
		const grouped = [
			{ id: "parent", type: "group", position: { x: 100, y: 100 } },
			{
				id: "child",
				type: "text",
				position: { x: 20, y: 30 },
				parentId: "parent",
				measured: { width: 100, height: 40 },
			},
		];
		expect(absoluteNodePosition(grouped[1], grouped)).toEqual({ x: 120, y: 130 });
		expect(frameBoundsForNodes(["child"], grouped, 0, 0)).toEqual({
			x: 120,
			y: 130,
			w: 100,
			h: 40,
		});
	});

	it("falls back to a default size until React Flow measures a node", () => {
		expect(nodeSize(nodes[2])).toEqual({ w: 150, h: 60 });
		expect(frameBoundsForNodes([], nodes)).toBeNull();
	});
});
