const STORAGE_PREFIX = "learner-map-segment-selection";

function storageKey(userId: string, assignmentId: string): string {
	return `${STORAGE_PREFIX}:${userId}:${assignmentId}`;
}

/**
 * Segment filter chosen by a learner for one assignment. An empty array means
 * "Semua" (every segment visible); null means the learner has not chosen yet.
 * Keyed by account so learners sharing a device keep their own view.
 */
export function readSegmentSelection(userId: string, assignmentId: string): string[] | null {
	if (typeof window === "undefined") return null;
	try {
		const raw = window.localStorage.getItem(storageKey(userId, assignmentId));
		if (raw === null) return null;
		const parsed: unknown = JSON.parse(raw);
		if (
			!Array.isArray(parsed) ||
			!parsed.every((segmentId): segmentId is string => typeof segmentId === "string")
		) {
			return null;
		}
		return parsed;
	} catch {
		// Storage can be unavailable or hold another app's value; a missing
		// preference must never block the learner.
		return null;
	}
}

export function writeSegmentSelection(
	userId: string,
	assignmentId: string,
	segmentIds: readonly string[],
): void {
	if (typeof window === "undefined") return;
	try {
		window.localStorage.setItem(storageKey(userId, assignmentId), JSON.stringify(segmentIds));
	} catch {
		// Quota or privacy mode: the filter still works for this page view.
	}
}
