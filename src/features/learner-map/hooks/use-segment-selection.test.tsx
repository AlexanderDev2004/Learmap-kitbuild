import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vite-plus/test";

import { useSegmentSelection } from "@/features/learner-map/hooks/use-segment-selection";
import { writeSegmentSelection } from "@/features/learner-map/lib/segment-selection-storage";

const segments = [{ id: "a" }, { id: "b" }, { id: "c" }];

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

function renderSelection(overrides: { assignmentId?: string; userId?: string } = {}) {
	return renderHook(() =>
		useSegmentSelection({
			assignmentId: overrides.assignmentId ?? "assignment-1",
			userId: overrides.userId ?? "student-1",
			segments,
		}),
	);
}

describe("useSegmentSelection", () => {
	beforeEach(() => {
		Object.defineProperty(window, "localStorage", {
			configurable: true,
			value: memoryStorage(),
		});
	});

	it("starts on the first segment and toggles several on top", () => {
		const { result } = renderSelection();

		expect(result.current.selectedSegmentIds).toEqual(["a"]);

		act(() => result.current.toggleSegment("b"));
		act(() => result.current.toggleSegment("c"));

		expect(result.current.selectedSegmentIds).toEqual(["a", "b", "c"]);
		expect(result.current.activeSegments.map((segment) => segment.id)).toEqual(["a", "b", "c"]);
	});

	it("restores the chosen segments after a remount", () => {
		const first = renderSelection();
		act(() => first.result.current.toggleSegment("c"));
		first.unmount();

		const second = renderSelection();

		expect(second.result.current.selectedSegmentIds).toEqual(["a", "c"]);
	});

	it("remembers Semua as an empty selection", () => {
		const first = renderSelection();
		act(() => first.result.current.toggleSegment("b"));
		act(() => first.result.current.selectAll());
		first.unmount();

		const second = renderSelection();

		expect(second.result.current.selectedSegmentIds).toEqual([]);
		expect(second.result.current.activeSegments).toEqual([]);
	});

	it("waits for the signed-in learner before restoring", () => {
		writeSegmentSelection("student-1", "assignment-1", ["a", "b"]);
		const { result, rerender } = renderHook(
			({ userId }: { userId: string | null }) =>
				useSegmentSelection({
					assignmentId: "assignment-1",
					userId,
					segments,
				}),
			{ initialProps: { userId: null as string | null } },
		);

		expect(result.current.selectedSegmentIds).toEqual(["a"]);

		rerender({ userId: "student-1" });

		expect(result.current.selectedSegmentIds).toEqual(["a", "b"]);
	});

	it("keeps choices separate per assignment", () => {
		const first = renderSelection();
		act(() => first.result.current.toggleSegment("b"));
		first.unmount();

		const second = renderSelection({ assignmentId: "assignment-2" });

		expect(second.result.current.selectedSegmentIds).toEqual(["a"]);
	});

	it("keeps choices separate per account", () => {
		const first = renderSelection();
		act(() => first.result.current.toggleSegment("b"));
		first.unmount();

		const second = renderSelection({ userId: "student-2" });

		expect(second.result.current.selectedSegmentIds).toEqual(["a"]);
	});

	it("starts on the first root segment of a nested tree", () => {
		const { result } = renderHook(() =>
			useSegmentSelection({
				assignmentId: "assignment-1",
				userId: "student-1",
				// The child row comes first but must not become the default view.
				segments: [
					{ id: "child", parentId: "root", orderIndex: 0 },
					{ id: "root", parentId: null, orderIndex: 0 },
				],
			}),
		);

		expect(result.current.selectedSegmentIds).toEqual(["root"]);
	});
});
