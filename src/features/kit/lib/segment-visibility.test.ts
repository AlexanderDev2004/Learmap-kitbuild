import { describe, expect, it } from "vite-plus/test";

import { hiddenSegmentNodeIds } from "@/features/kit/lib/segment-visibility";

const segments = [
	{ id: "a", nodeIds: ["1", "2"] },
	{ id: "b", nodeIds: ["3"] },
	{ id: "c", nodeIds: ["4"] },
];

describe("hiddenSegmentNodeIds", () => {
	it("menampilkan seluruh peta saat tidak ada segmen yang dipilih", () => {
		expect(hiddenSegmentNodeIds(segments, [])).toEqual(new Set());
		expect(hiddenSegmentNodeIds(segments, ["tidak-ada"])).toEqual(new Set());
	});

	it("menyembunyikan konsep di luar satu segmen", () => {
		expect(hiddenSegmentNodeIds(segments, ["b"])).toEqual(new Set(["1", "2", "4"]));
	});

	it("menggabungkan konsep dari beberapa segmen yang dipilih", () => {
		expect(hiddenSegmentNodeIds(segments, ["a", "b"])).toEqual(new Set(["4"]));
		expect(hiddenSegmentNodeIds(segments, ["a", "c"])).toEqual(new Set(["3"]));
	});
});
