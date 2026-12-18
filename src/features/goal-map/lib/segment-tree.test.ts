import { describe, expect, it } from "vite-plus/test";

import {
	allowedParents,
	descendantSegmentIds,
	directNodeIdsOf,
	flattenSegmentTree,
	inheritedNodeIdsOf,
	segmentTreeLabels,
	sortParentsFirst,
	validateParent,
	withEffectiveNodeIds,
} from "@/features/goal-map/lib/segment-tree";

type Row = {
	id: string;
	parentId?: string | null;
	configId?: string | null;
	orderIndex?: number;
	nodeIds?: string[];
};

const rows: Row[] = [
	{ id: "root", parentId: null, configId: "c1", orderIndex: 0, nodeIds: ["a"] },
	{ id: "child", parentId: "root", configId: "c1", orderIndex: 0, nodeIds: ["b"] },
	{ id: "grand", parentId: "child", configId: "c1", orderIndex: 0, nodeIds: ["c"] },
	{ id: "other", parentId: null, configId: "c1", orderIndex: 1, nodeIds: ["d"] },
];

describe("segment-tree", () => {
	it("computes effective membership as the union of a subtree", () => {
		const effective = withEffectiveNodeIds(rows);
		expect(effective.find((row) => row.id === "root")?.nodeIds).toEqual(["a", "b", "c"]);
		expect(effective.find((row) => row.id === "child")?.nodeIds).toEqual(["b", "c"]);
		expect(effective.find((row) => row.id === "grand")?.nodeIds).toEqual(["c"]);
		expect(effective.find((row) => row.id === "other")?.nodeIds).toEqual(["d"]);
	});

	it("separates direct ownership from inherited concepts", () => {
		const effective = withEffectiveNodeIds(rows);
		expect(directNodeIdsOf(effective, "root")).toEqual(["a"]);
		expect([...inheritedNodeIdsOf(effective, "root")].sort()).toEqual(["b", "c"]);
		expect(directNodeIdsOf(effective, "child")).toEqual(["b"]);
		expect(directNodeIdsOf(effective, "other")).toEqual(["d"]);
	});

	it("lists descendants cycle-safely", () => {
		const cyclic: Row[] = [{ id: "x", parentId: "y" }, { id: "y", parentId: "x" }, { id: "z" }];
		expect(descendantSegmentIds(cyclic, "x")).toEqual(new Set(["y"]));
	});

	it("validates possible parents without creating cycles", () => {
		expect(validateParent(rows, "grand", "other")).toEqual({ ok: true });
		expect(validateParent(rows, "root", "grand")).toEqual({
			ok: false,
			reason: "cycle",
		});
		expect(validateParent(rows, "root", "child")).toEqual({
			ok: false,
			reason: "cycle",
		});
		expect(validateParent(rows, "child", "child")).toEqual({
			ok: false,
			reason: "self",
		});
		expect(validateParent(rows, "child", "missing")).toEqual({
			ok: false,
			reason: "missing",
		});
		expect(validateParent(rows, "root", null)).toEqual({ ok: true });
		expect(
			validateParent([...rows, { id: "far", parentId: null, configId: "c2" }], "root", "far"),
		).toEqual({ ok: false, reason: "config" });
		expect(allowedParents(rows, "root").map((row) => row.id)).toEqual(["other"]);
	});

	it("flattens the tree with depth for display", () => {
		expect(flattenSegmentTree(rows).map(({ segment, depth }) => [segment.id, depth])).toEqual([
			["root", 0],
			["child", 1],
			["grand", 2],
			["other", 0],
		]);
	});

	it("numbers nested segments by their branch", () => {
		const labels = segmentTreeLabels(rows);
		expect(labels.get("root")).toBe("1");
		expect(labels.get("child")).toBe("1.1");
		expect(labels.get("grand")).toBe("1.1.1");
		expect(labels.get("other")).toBe("2");
	});

	it("orders copied rows so parents come before children", () => {
		const reversed = [...rows].reverse();
		const orderedIds = sortParentsFirst(reversed).map((row) => row.id);
		expect(orderedIds.indexOf("root")).toBeLessThan(orderedIds.indexOf("child"));
		expect(orderedIds.indexOf("child")).toBeLessThan(orderedIds.indexOf("grand"));
		expect(orderedIds).toContain("other");
	});
});
