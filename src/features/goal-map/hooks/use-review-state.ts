import { useCallback, useEffect, useState } from "react";

import {
	clearReviewState,
	readReviewState,
	writeReviewState,
} from "@/features/goal-map/lib/review-state-storage";

interface UseReviewStateOptions {
	goalMapId: string;
	/** Null until the signed-in teacher/admin is known. */
	userId: string | null;
	/** False while the map or its segments are still loading. */
	enabled: boolean;
	/** Segmentation configuration currently shown by the editor. */
	configId: string | null;
	/** Applies the configuration saved in the previous Review session. */
	onRestoreConfig: (configId: string) => void;
}

/**
 * Review mode of the goal-map editor plus its segment filter. A teacher/admin
 * keeps the same Review view after refreshing or reopening the tab; exiting
 * Review clears the saved session.
 */
export function useReviewState({
	goalMapId,
	userId,
	enabled,
	configId,
	onRestoreConfig,
}: UseReviewStateOptions) {
	const [reviewMode, setReviewMode] = useState(false);
	const [reviewSegmentIds, setReviewSegmentIds] = useState<string[]>([]);
	const [restoredFor, setRestoredFor] = useState<string | null>(null);
	const restoreKey = userId ? `${userId}:${goalMapId}` : null;

	// Restore only after the signed-in account and the map's segments are known,
	// so Review never opens on an empty editor while a query is in flight.
	useEffect(() => {
		if (!enabled || !userId || !restoreKey || restoredFor === restoreKey) return;
		const stored = readReviewState(userId, goalMapId);
		setReviewMode(stored?.active ?? false);
		setReviewSegmentIds(stored?.segmentIds ?? []);
		if (stored?.configId) onRestoreConfig(stored.configId);
		setRestoredFor(restoreKey);
	}, [enabled, restoreKey, goalMapId, userId, restoredFor, onRestoreConfig]);

	useEffect(() => {
		if (!enabled || !userId || !restoreKey || restoredFor !== restoreKey) return;
		if (!reviewMode) {
			clearReviewState(userId, goalMapId);
			return;
		}
		writeReviewState(userId, goalMapId, {
			active: true,
			configId,
			segmentIds: reviewSegmentIds,
		});
	}, [
		configId,
		enabled,
		goalMapId,
		userId,
		restoreKey,
		restoredFor,
		reviewMode,
		reviewSegmentIds,
	]);

	const toggleReviewSegment = useCallback((segmentId: string) => {
		setReviewSegmentIds((prev) =>
			prev.includes(segmentId) ? prev.filter((id) => id !== segmentId) : [...prev, segmentId],
		);
	}, []);
	const selectAll = useCallback(() => setReviewSegmentIds([]), []);
	const startReview = useCallback(() => {
		setReviewSegmentIds([]);
		setReviewMode(true);
	}, []);
	const exitReview = useCallback(() => {
		setReviewMode(false);
		setReviewSegmentIds([]);
	}, []);

	return {
		reviewMode,
		reviewSegmentIds,
		toggleReviewSegment,
		selectAll,
		startReview,
		exitReview,
	};
}
