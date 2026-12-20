import type { MapSegmentOutput } from "./map-segment-service";
import { directNodeIdsOf } from "./segment-tree";

/**
 * What the editor has to send to turn the current segments back into a snapshot
 * taken before an undoable action.
 */
export type SegmentRestorePlan = {
	/** Segments that exist now but not in the snapshot: undo created them. */
	removeIds: string[];
	/** Segments whose saved fields differ from the snapshot. */
	updates: Array<{
		id: string;
		configId: string;
		name: string;
		color: string | null;
		orderIndex: number;
		parentId: string | null;
		nodeIds: string[];
		frameBounds: MapSegmentOutput["frameBounds"];
		framePolygon: MapSegmentOutput["framePolygon"];
		locked: boolean;
		rotation: number;
	}>;
};

function sameNumber(a: number, b: number): boolean {
	return Math.abs(a - b) < 0.5;
}

function sameBounds(
	a: MapSegmentOutput["frameBounds"],
	b: MapSegmentOutput["frameBounds"],
): boolean {
	if (a === null || b === null) return a === b;
	return (
		sameNumber(a.x, b.x) && sameNumber(a.y, b.y) && sameNumber(a.w, b.w) && sameNumber(a.h, b.h)
	);
}

function samePolygon(
	a: MapSegmentOutput["framePolygon"],
	b: MapSegmentOutput["framePolygon"],
): boolean {
	if (a === null || b === null) return a === b;
	if (a.length !== b.length) return false;
	return a.every(
		(point, index) => sameNumber(point.x, b[index].x) && sameNumber(point.y, b[index].y),
	);
}

function sameIds(a: readonly string[], b: readonly string[]): boolean {
	if (a.length !== b.length) return false;
	const left = [...a].sort();
	const right = [...b].sort();
	return left.every((id, index) => id === right[index]);
}

/**
 * Diff two segment lists. Direct membership is compared (not the effective
 * union) because that is what `saveSegment` writes; a child's concepts must not
 * be claimed by its parent when restoring an old snapshot.
 *
 * Segments missing from `current` were deleted after the snapshot. The server
 * has no undelete endpoint, so they are skipped rather than resurrected.
 */
export function planSegmentRestore(
	current: readonly MapSegmentOutput[],
	target: readonly MapSegmentOutput[],
): SegmentRestorePlan {
	const currentById = new Map(current.map((segment) => [segment.id, segment]));
	const targetIds = new Set(target.map((segment) => segment.id));
	const removeIds = current
		.filter((segment) => !targetIds.has(segment.id))
		.map((segment) => segment.id);

	const updates: SegmentRestorePlan["updates"] = [];
	for (const wanted of target) {
		const now = currentById.get(wanted.id);
		if (!now) continue;
		const wantedNodeIds = directNodeIdsOf(target, wanted.id);
		const currentNodeIds = directNodeIdsOf(current, wanted.id);
		const changed =
			now.name !== wanted.name ||
			(now.color ?? null) !== (wanted.color ?? null) ||
			now.orderIndex !== wanted.orderIndex ||
			(now.parentId ?? null) !== (wanted.parentId ?? null) ||
			now.locked !== wanted.locked ||
			!sameNumber(now.rotation, wanted.rotation) ||
			!sameBounds(now.frameBounds, wanted.frameBounds) ||
			!samePolygon(now.framePolygon, wanted.framePolygon) ||
			!sameIds(currentNodeIds, wantedNodeIds);
		if (!changed) continue;
		updates.push({
			id: wanted.id,
			configId: wanted.configId,
			name: wanted.name,
			color: wanted.color ?? null,
			orderIndex: wanted.orderIndex,
			parentId: wanted.parentId ?? null,
			nodeIds: wantedNodeIds,
			frameBounds: wanted.frameBounds,
			framePolygon: wanted.framePolygon,
			locked: wanted.locked,
			rotation: wanted.rotation,
		});
	}
	return { removeIds, updates };
}
