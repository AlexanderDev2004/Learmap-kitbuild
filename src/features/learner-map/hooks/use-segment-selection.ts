import { useCallback, useEffect, useMemo, useState } from "react";

import {
	readSegmentSelection,
	writeSegmentSelection,
} from "@/features/learner-map/lib/segment-selection-storage";

interface SegmentOption {
	id: string;
}

interface UseSegmentSelectionOptions<T extends SegmentOption> {
	assignmentId: string;
	/** Null until the signed-in learner is known. */
	userId: string | null;
	segments: readonly T[];
}

type SegmentSelection = { kind: "auto" } | { kind: "segments"; ids: string[] };

/**
 * Which segments the learner keeps visible on the canvas. The default is the
 * first segment; an explicit choice is remembered per assignment and account,
 * so refreshing the page keeps the same view without leaking it to another
 * learner on the same device. An empty explicit choice means the full map.
 */
export function useSegmentSelection<T extends SegmentOption>({
	assignmentId,
	userId,
	segments,
}: UseSegmentSelectionOptions<T>) {
	const [selection, setSelection] = useState<SegmentSelection>({ kind: "auto" });
	const [restoredSelectionFor, setRestoredSelectionFor] = useState<string | null>(null);
	const restoreKey = userId ? `${userId}:${assignmentId}` : null;

	// Restore after mount, once the account is known, so the first client render
	// still matches the server and no other learner's choice is applied.
	useEffect(() => {
		if (!userId || !restoreKey || restoredSelectionFor === restoreKey) return;
		const storedIds = readSegmentSelection(userId, assignmentId);
		setSelection(storedIds === null ? { kind: "auto" } : { kind: "segments", ids: storedIds });
		setRestoredSelectionFor(restoreKey);
	}, [assignmentId, restoreKey, restoredSelectionFor, userId]);

	const selectedSegmentIds = useMemo(
		() => (selection.kind === "auto" ? (segments[0] ? [segments[0].id] : []) : selection.ids),
		[selection, segments],
	);
	const activeSegments = useMemo(
		() => selectedSegmentIds.flatMap((id) => segments.filter((segment) => segment.id === id)),
		[selectedSegmentIds, segments],
	);

	const toggleSegment = useCallback(
		(segmentId: string) => {
			setSelection((prev) => {
				const currentIds =
					prev.kind === "auto" ? (segments[0] ? [segments[0].id] : []) : prev.ids;
				const ids = currentIds.includes(segmentId)
					? currentIds.filter((id) => id !== segmentId)
					: [...currentIds, segmentId];
				return { kind: "segments", ids };
			});
		},
		[segments],
	);
	const selectAll = useCallback(() => setSelection({ kind: "segments", ids: [] }), []);

	// Persist only explicit choices, never the default first-segment preview.
	// Stale ids from a segment design that no longer exists are dropped.
	useEffect(() => {
		if (!userId || !restoreKey || restoredSelectionFor !== restoreKey) return;
		if (selection.kind !== "segments" || segments.length === 0) return;
		const available = new Set(segments.map((segment) => segment.id));
		writeSegmentSelection(
			userId,
			assignmentId,
			selection.ids.filter((segmentId) => available.has(segmentId)),
		);
	}, [assignmentId, restoreKey, restoredSelectionFor, selection, segments, userId]);

	return { selectedSegmentIds, activeSegments, toggleSegment, selectAll };
}
