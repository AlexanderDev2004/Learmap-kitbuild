const STORAGE_PREFIX = "goal-map-review";

export interface GoalMapReviewState {
	active: boolean;
	configId: string | null;
	segmentIds: string[];
}

function storageKey(userId: string, goalMapId: string): string {
	return `${STORAGE_PREFIX}:${userId}:${goalMapId}`;
}

function reviewStorage(): Storage | null {
	if (typeof window === "undefined") return null;
	try {
		return window.localStorage;
	} catch {
		return null;
	}
}

/**
 * Review session of a teacher/admin for one goal map: whether Review is open
 * and which config/segments are visible. Kept in localStorage so the session
 * survives closing and reopening the tab until the teacher explicitly exits.
 */
export function readReviewState(userId: string, goalMapId: string): GoalMapReviewState | null {
	const store = reviewStorage();
	if (!store) return null;
	try {
		const raw = store.getItem(storageKey(userId, goalMapId));
		if (raw === null) return null;
		const parsed: unknown = JSON.parse(raw);
		if (typeof parsed !== "object" || parsed === null) return null;
		const { active, configId, segmentIds } = parsed as Record<string, unknown>;
		if (
			typeof active !== "boolean" ||
			(configId !== undefined && configId !== null && typeof configId !== "string") ||
			!Array.isArray(segmentIds) ||
			!segmentIds.every((segmentId): segmentId is string => typeof segmentId === "string")
		) {
			return null;
		}
		return {
			active,
			configId: typeof configId === "string" ? configId : null,
			segmentIds,
		};
	} catch {
		return null;
	}
}

export function writeReviewState(
	userId: string,
	goalMapId: string,
	state: GoalMapReviewState,
): void {
	const store = reviewStorage();
	if (!store) return;
	try {
		store.setItem(storageKey(userId, goalMapId), JSON.stringify(state));
	} catch {
		// Quota or privacy mode: Review still works for the current page view.
	}
}

export function clearReviewState(userId: string, goalMapId: string): void {
	const store = reviewStorage();
	if (!store) return;
	try {
		store.removeItem(storageKey(userId, goalMapId));
	} catch {
		// Nothing to clean up when storage is unavailable.
	}
}
