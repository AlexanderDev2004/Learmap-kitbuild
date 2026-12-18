import { describe, expect, it } from "vite-plus/test";

import { hiddenSegmentNodeIds } from "@/features/kit/lib/segment-visibility";

const segments = [
	{ id: "a", nodeIds: ["1", "2"] },
	{ id: "b", nodeIds: ["3"] },
	{ id: "c", nodeIds: ["4"] },
];
// Node 5 is a concept that was never assigned to any segment.
const mapNodeIds = ["1", "2", "3", "4", "5"];

describe("hiddenSegmentNodeIds", () => {
	it("menampilkan seluruh peta saat tidak ada segmen yang dipilih", () => {
		expect(hiddenSegmentNodeIds(segments, [], mapNodeIds)).toEqual(new Set());
		expect(hiddenSegmentNodeIds(segments, ["tidak-ada"], mapNodeIds)).toEqual(new Set());
	});

	it("menyembunyikan konsep di luar satu segmen, termasuk yang belum masuk segmen", () => {
		expect(hiddenSegmentNodeIds(segments, ["b"], mapNodeIds)).toEqual(
			new Set(["1", "2", "4", "5"]),
		);
	});

	it("menggabungkan konsep dari beberapa segmen yang dipilih", () => {
		expect(hiddenSegmentNodeIds(segments, ["a", "b"], mapNodeIds)).toEqual(new Set(["4", "5"]));
		expect(hiddenSegmentNodeIds(segments, ["a", "c"], mapNodeIds)).toEqual(new Set(["3", "5"]));
	});

	it("menampilkan seluruh subtree saat segmen induk dipilih", () => {
		const nested = [
			{ id: "parent", parentId: null, nodeIds: ["1", "2"] },
			{ id: "child", parentId: "parent", nodeIds: ["3"] },
			{ id: "other", parentId: null, nodeIds: ["4"] },
		];
		// A parent owns both its own concepts and its child's concepts.
		expect(hiddenSegmentNodeIds(nested, ["parent"], ["1", "2", "3", "4", "5"])).toEqual(
			new Set(["4", "5"]),
		);
		// Selecting only the child does not reveal the parent's own concepts.
		expect(hiddenSegmentNodeIds(nested, ["child"], ["1", "2", "3", "4", "5"])).toEqual(
			new Set(["1", "2", "4", "5"]),
		);
	});
});
