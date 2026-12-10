import { beforeEach, describe, expect, it } from "vite-plus/test";

import {
	readSegmentSelection,
	writeSegmentSelection,
} from "@/features/learner-map/lib/segment-selection-storage";

function memoryStorage(): Storage {
	const values = new Map<string, string>();
	return {
		get length() {
			return values.size;
		},
		clear: () => values.clear(),
		getItem: (key) => values.get(key) ?? null,
		key: (index) => [...values.keys()][index] ?? null,
		removeItem: (key) => {
			values.delete(key);
		},
		setItem: (key, value) => {
			values.set(key, value);
		},
	};
}

describe("segment selection storage", () => {
	beforeEach(() => {
		Object.defineProperty(window, "localStorage", {
			configurable: true,
			value: memoryStorage(),
		});
	});

	it("returns null when the learner has not chosen a filter", () => {
		expect(readSegmentSelection("student-1", "assignment-1")).toBeNull();
	});

	it("keeps the selected segments separate per assignment", () => {
		writeSegmentSelection("student-1", "assignment-1", ["segment-1", "segment-2"]);
		writeSegmentSelection("student-1", "assignment-2", ["segment-3"]);

		expect(readSegmentSelection("student-1", "assignment-1")).toEqual([
			"segment-1",
			"segment-2",
		]);
		expect(readSegmentSelection("student-1", "assignment-2")).toEqual(["segment-3"]);
	});

	it("keeps the selected segments separate per account", () => {
		writeSegmentSelection("student-1", "assignment-1", ["segment-1"]);
		writeSegmentSelection("student-2", "assignment-1", ["segment-2"]);

		expect(readSegmentSelection("student-1", "assignment-1")).toEqual(["segment-1"]);
		expect(readSegmentSelection("student-2", "assignment-1")).toEqual(["segment-2"]);
	});

	it("remembers an empty selection as Semua", () => {
		writeSegmentSelection("student-1", "assignment-1", []);

		expect(readSegmentSelection("student-1", "assignment-1")).toEqual([]);
	});

	it("ignores a corrupted stored value", () => {
		window.localStorage.setItem(
			"learner-map-segment-selection:student-1:assignment-1",
			"{broken",
		);

		expect(readSegmentSelection("student-1", "assignment-1")).toBeNull();
	});
});
