import { beforeEach, describe, expect, it } from "vite-plus/test";

import {
	clearReviewState,
	readReviewState,
	writeReviewState,
} from "@/features/goal-map/lib/review-state-storage";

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

describe("review state storage", () => {
	beforeEach(() => {
		Object.defineProperty(window, "localStorage", {
			configurable: true,
			value: memoryStorage(),
		});
	});

	it("returns null when Review was never opened", () => {
		expect(readReviewState("teacher-1", "map-1")).toBeNull();
	});

	it("stores the Review session in localStorage so it outlives the tab", () => {
		writeReviewState("teacher-1", "map-1", {
			active: true,
			configId: "config-1",
			segmentIds: ["segment-1", "segment-2"],
		});

		expect(window.localStorage.getItem("goal-map-review:teacher-1:map-1")).not.toBeNull();
		expect(readReviewState("teacher-1", "map-1")).toEqual({
			active: true,
			configId: "config-1",
			segmentIds: ["segment-1", "segment-2"],
		});
	});

	it("keeps Review sessions separate per teacher account", () => {
		writeReviewState("teacher-1", "map-1", {
			active: true,
			configId: "config-1",
			segmentIds: ["segment-1"],
		});
		writeReviewState("teacher-2", "map-1", {
			active: true,
			configId: "config-2",
			segmentIds: ["segment-2"],
		});

		expect(readReviewState("teacher-1", "map-1")?.configId).toBe("config-1");
		expect(readReviewState("teacher-2", "map-1")?.configId).toBe("config-2");
	});

	it("clears the saved session on exit", () => {
		writeReviewState("teacher-1", "map-1", {
			active: true,
			configId: "config-1",
			segmentIds: ["segment-1"],
		});
		clearReviewState("teacher-1", "map-1");

		expect(readReviewState("teacher-1", "map-1")).toBeNull();
	});

	it("ignores a corrupted stored value", () => {
		window.localStorage.setItem("goal-map-review:teacher-1:map-1", "not json");

		expect(readReviewState("teacher-1", "map-1")).toBeNull();
	});
});
