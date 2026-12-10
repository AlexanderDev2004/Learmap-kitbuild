import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { useReviewState } from "@/features/goal-map/hooks/use-review-state";
import { writeReviewState } from "@/features/goal-map/lib/review-state-storage";

const noop = () => {};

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

describe("useReviewState", () => {
	beforeEach(() => {
		Object.defineProperty(window, "localStorage", {
			configurable: true,
			value: memoryStorage(),
		});
	});

	it("restores Review, its config, and its segments after a remount", () => {
		const first = renderHook(() =>
			useReviewState({
				goalMapId: "map-1",
				userId: "teacher-1",
				enabled: true,
				configId: "config-1",
				onRestoreConfig: noop,
			}),
		);
		expect(first.result.current.reviewMode).toBe(false);

		act(() => first.result.current.startReview());
		act(() => first.result.current.toggleReviewSegment("segment-1"));
		act(() => first.result.current.toggleReviewSegment("segment-2"));
		expect(first.result.current.reviewSegmentIds).toEqual(["segment-1", "segment-2"]);
		first.unmount();

		const restoreConfig = vi.fn<(configId: string) => void>();
		const second = renderHook(() =>
			useReviewState({
				goalMapId: "map-1",
				userId: "teacher-1",
				enabled: true,
				configId: "config-2",
				onRestoreConfig: restoreConfig,
			}),
		);

		expect(second.result.current.reviewMode).toBe(true);
		expect(second.result.current.reviewSegmentIds).toEqual(["segment-1", "segment-2"]);
		expect(restoreConfig).toHaveBeenCalledWith("config-1");
	});

	it("clears the saved session when Review is exited", () => {
		const first = renderHook(() =>
			useReviewState({
				goalMapId: "map-1",
				userId: "teacher-1",
				enabled: true,
				configId: "config-1",
				onRestoreConfig: noop,
			}),
		);
		act(() => first.result.current.startReview());
		act(() => first.result.current.toggleReviewSegment("segment-1"));
		act(() => first.result.current.exitReview());
		first.unmount();

		const second = renderHook(() =>
			useReviewState({
				goalMapId: "map-1",
				userId: "teacher-1",
				enabled: true,
				configId: "config-1",
				onRestoreConfig: noop,
			}),
		);

		expect(second.result.current.reviewMode).toBe(false);
		expect(second.result.current.reviewSegmentIds).toEqual([]);
	});

	it("waits for the map data before restoring the saved config", () => {
		writeReviewState("teacher-1", "map-1", {
			active: true,
			configId: "config-2",
			segmentIds: ["segment-2"],
		});
		const restoreConfig = vi.fn<(configId: string) => void>();
		const { result, rerender } = renderHook(
			({ enabled }) =>
				useReviewState({
					goalMapId: "map-1",
					userId: "teacher-1",
					enabled,
					configId: "config-1",
					onRestoreConfig: restoreConfig,
				}),
			{ initialProps: { enabled: false } },
		);

		expect(result.current.reviewMode).toBe(false);
		expect(restoreConfig).not.toHaveBeenCalled();

		rerender({ enabled: true });

		expect(result.current.reviewMode).toBe(true);
		expect(result.current.reviewSegmentIds).toEqual(["segment-2"]);
		expect(restoreConfig).toHaveBeenCalledWith("config-2");
	});

	it("waits for the signed-in account before restoring", () => {
		writeReviewState("teacher-1", "map-1", {
			active: true,
			configId: "config-2",
			segmentIds: ["segment-2"],
		});
		const restoreConfig = vi.fn<(configId: string) => void>();
		const { result, rerender } = renderHook(
			({ userId }: { userId: string | null }) =>
				useReviewState({
					goalMapId: "map-1",
					userId,
					enabled: true,
					configId: "config-1",
					onRestoreConfig: restoreConfig,
				}),
			{ initialProps: { userId: null as string | null } },
		);

		expect(result.current.reviewMode).toBe(false);
		expect(restoreConfig).not.toHaveBeenCalled();

		rerender({ userId: "teacher-1" });

		expect(result.current.reviewMode).toBe(true);
		expect(result.current.reviewSegmentIds).toEqual(["segment-2"]);
		expect(restoreConfig).toHaveBeenCalledWith("config-2");
	});

	it("keeps Review sessions separate per goal map", () => {
		const first = renderHook(() =>
			useReviewState({
				goalMapId: "map-1",
				userId: "teacher-1",
				enabled: true,
				configId: "config-1",
				onRestoreConfig: noop,
			}),
		);
		act(() => first.result.current.startReview());
		act(() => first.result.current.toggleReviewSegment("segment-1"));
		first.unmount();

		const second = renderHook(() =>
			useReviewState({
				goalMapId: "map-2",
				userId: "teacher-1",
				enabled: true,
				configId: "config-1",
				onRestoreConfig: noop,
			}),
		);

		expect(second.result.current.reviewMode).toBe(false);
	});

	it("keeps Review sessions separate per teacher account", () => {
		const first = renderHook(() =>
			useReviewState({
				goalMapId: "map-1",
				userId: "teacher-1",
				enabled: true,
				configId: "config-1",
				onRestoreConfig: noop,
			}),
		);
		act(() => first.result.current.startReview());
		act(() => first.result.current.toggleReviewSegment("segment-1"));
		first.unmount();

		const second = renderHook(() =>
			useReviewState({
				goalMapId: "map-1",
				userId: "teacher-2",
				enabled: true,
				configId: "config-1",
				onRestoreConfig: noop,
			}),
		);

		expect(second.result.current.reviewMode).toBe(false);
	});
});
