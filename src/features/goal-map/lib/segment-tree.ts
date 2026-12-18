/**
 * Pure helpers for nested segments: a segment may have children (same
 * configuration), and a parent's effective membership is the union of its own
 * direct concepts plus everything its descendants own. The whole tree works on
 * plain data so the service, the learner query and the editor share one model.
 */

export type SegmentTreeItem = {
	id: string;
	parentId?: string | null;
	configId?: string | null;
	orderIndex?: number;
	/** Direct ownership while building, effective (union) membership when read. */
	nodeIds?: readonly string[];
};

/** Key in the children map for the root level (segment ids are uuids). */
export const ROOT_SEGMENT_KEY = "";

/** Children of each parent, ordered. A missing/unknown parent means root. */
export function buildSegmentChildren<T extends SegmentTreeItem>(
	segments: readonly T[],
): Map<string, T[]> {
	const byId = new Map(segments.map((segment) => [segment.id, segment]));
	const position = new Map(segments.map((segment, index) => [segment.id, index]));
	const children = new Map<string, T[]>();
	const roots: T[] = [];
	for (const segment of segments) {
		const parent = segment.parentId ? byId.get(segment.parentId) : undefined;
		// An unknown parent (or a self-reference from bad data) leaves the
		// segment at the root level instead of hiding it.
		const linked =
			parent &&
			parent.id !== segment.id &&
			(parent.configId == null ||
				segment.configId == null ||
				parent.configId === segment.configId);
		if (!linked) {
			roots.push(segment);
			continue;
		}
		const bucket = children.get(segment.parentId as string) ?? [];
		bucket.push(segment);
		children.set(segment.parentId as string, bucket);
	}
	const byOrder = (a: T, b: T) =>
		(a.orderIndex ?? position.get(a.id) ?? 0) - (b.orderIndex ?? position.get(b.id) ?? 0);
	roots.sort(byOrder);
	for (const bucket of children.values()) bucket.sort(byOrder);
	children.set(ROOT_SEGMENT_KEY, roots);
	return children;
}

/**
 * Every segment below `id`, cycle-safe: a corrupted chain never loops forever,
 * it just stops contributing descendants.
 */
export function descendantSegmentIds<T extends SegmentTreeItem>(
	segments: readonly T[],
	id: string,
): Set<string> {
	const children = buildSegmentChildren(segments);
	const descendants = new Set<string>();
	const queue = [...(children.get(id) ?? [])];
	while (queue.length > 0) {
		const next = queue.shift();
		if (!next || descendants.has(next.id) || next.id === id) continue;
		descendants.add(next.id);
		queue.push(...(children.get(next.id) ?? []));
	}
	return descendants;
}

/** True when `candidate` is `id` itself or anywhere below it. */
export function isSelfOrDescendant<T extends SegmentTreeItem>(
	segments: readonly T[],
	id: string,
	candidate: string,
): boolean {
	return id === candidate || descendantSegmentIds(segments, id).has(candidate);
}

/**
 * Replace every segment's `nodeIds` with its effective membership: direct
 * concepts plus all concepts owned by descendants. Used wherever the outside
 * world sees segments (visibility, learner bar, analyzer).
 */
export function withEffectiveNodeIds<T extends SegmentTreeItem>(segments: readonly T[]): T[] {
	const byId = new Map(segments.map((segment) => [segment.id, segment]));
	const children = buildSegmentChildren(segments);
	const cache = new Map<string, Set<string>>();
	const resolve = (id: string, seen: Set<string>): Set<string> => {
		const cached = cache.get(id);
		if (cached) return cached;
		if (seen.has(id)) return new Set();
		seen.add(id);
		const segment = byId.get(id);
		const union = new Set<string>(segment?.nodeIds ?? []);
		for (const child of children.get(id) ?? []) {
			for (const nodeId of resolve(child.id, seen)) union.add(nodeId);
		}
		cache.set(id, union);
		return union;
	};
	return segments.map((segment) => ({
		...segment,
		nodeIds: [...resolve(segment.id, new Set())],
	}));
}

/**
 * Concepts the segment owns itself, given effective membership. Anything a
 * descendant owns is inherited, not direct.
 */
export function directNodeIdsOf<T extends SegmentTreeItem>(
	segments: readonly T[],
	id: string,
): string[] {
	const segment = segments.find((candidate) => candidate.id === id);
	if (!segment) return [];
	const descendants = descendantSegmentIds(segments, id);
	if (descendants.size === 0) return [...(segment.nodeIds ?? [])];
	const inherited = new Set<string>();
	for (const descendantId of descendants) {
		const descendant = segments.find((candidate) => candidate.id === descendantId);
		for (const nodeId of descendant?.nodeIds ?? []) inherited.add(nodeId);
	}
	return (segment.nodeIds ?? []).filter((nodeId) => !inherited.has(nodeId));
}

/** Concepts that reach this segment only through one of its descendants. */
export function inheritedNodeIdsOf<T extends SegmentTreeItem>(
	segments: readonly T[],
	id: string,
): Set<string> {
	const direct = new Set(directNodeIdsOf(segments, id));
	const segment = segments.find((candidate) => candidate.id === id);
	return new Set((segment?.nodeIds ?? []).filter((nodeId) => !direct.has(nodeId)));
}

/**
 * Direct owner of every concept: effective membership minus whatever a
 * descendant owns, so a concept inherited by a parent still points at the
 * segment the teacher actually assigned it to.
 */
export function directOwnerByNodeId<T extends SegmentTreeItem>(
	segments: readonly T[],
): Map<string, T> {
	const owners = new Map<string, T>();
	for (const segment of segments) {
		for (const nodeId of directNodeIdsOf(segments, segment.id)) {
			if (!owners.has(nodeId)) owners.set(nodeId, segment);
		}
	}
	return owners;
}

/** Parent/child order for lists and bars: roots first, then their subtrees. */
export function flattenSegmentTree<T extends SegmentTreeItem>(
	segments: readonly T[],
): Array<{ segment: T; depth: number }> {
	const children = buildSegmentChildren(segments);
	const flat: Array<{ segment: T; depth: number }> = [];
	const seen = new Set<string>();
	const walk = (list: readonly T[], depth: number) => {
		for (const segment of list) {
			if (seen.has(segment.id)) continue;
			seen.add(segment.id);
			flat.push({ segment, depth });
			walk(children.get(segment.id) ?? [], depth + 1);
		}
	};
	walk(children.get(ROOT_SEGMENT_KEY) ?? [], 0);
	// Orphans (parent outside the visible set) keep their place at the end
	// instead of disappearing from the list.
	for (const segment of segments) {
		if (!seen.has(segment.id)) flat.push({ segment, depth: 0 });
	}
	return flat;
}

/**
 * Number each segment by its position among its siblings ("1", "1.1", "2"), so
 * a nested segment reads as a branch of its parent instead of a flat list.
 */
export function segmentTreeLabels<T extends SegmentTreeItem>(
	segments: readonly T[],
): Map<string, string> {
	const children = buildSegmentChildren(segments);
	const labels = new Map<string, string>();
	const walk = (list: readonly T[], prefix: string) => {
		list.forEach((segment, index) => {
			const label = prefix ? `${prefix}.${index + 1}` : `${index + 1}`;
			labels.set(segment.id, label);
			walk(children.get(segment.id) ?? [], label);
		});
	};
	walk(children.get(ROOT_SEGMENT_KEY) ?? [], "");
	return labels;
}

export type ParentValidation =
	| { ok: true }
	| { ok: false; reason: "missing" | "self" | "cycle" | "config" };

/**
 * Whether `parentId` may become the parent of `id`. `id` may be null for a
 * brand-new segment. The parent must exist in the same configuration, must not
 * be the segment itself, and must not sit inside the segment's own subtree.
 */
export function validateParent<T extends SegmentTreeItem>(
	segments: readonly T[],
	id: string | null | undefined,
	parentId: string | null | undefined,
): ParentValidation {
	if (!parentId) return { ok: true };
	const parent = segments.find((candidate) => candidate.id === parentId);
	if (!parent) return { ok: false, reason: "missing" };
	const self = id ? segments.find((candidate) => candidate.id === id) : undefined;
	if (id && parent.id === id) return { ok: false, reason: "self" };
	if (self?.configId != null && parent.configId != null && self.configId !== parent.configId) {
		return { ok: false, reason: "config" };
	}
	if (id && descendantSegmentIds(segments, id).has(parentId)) {
		return { ok: false, reason: "cycle" };
	}
	return { ok: true };
}

/** Segments that may become the parent of `id`: same config, outside its subtree. */
export function allowedParents<T extends SegmentTreeItem>(
	segments: readonly T[],
	id: string | null | undefined,
): T[] {
	return segments.filter((segment) => !id || !isSelfOrDescendant(segments, id, segment.id));
}

/**
 * Order rows so every parent comes before its children — required when
 * re-inserting a copied tree into a table with a foreign key on `parentId`.
 * Original order is preserved inside each level; a corrupted cycle is kept
 * (in original order) rather than dropped.
 */
export function sortParentsFirst<T extends SegmentTreeItem>(segments: readonly T[]): T[] {
	const ids = new Set(segments.map((segment) => segment.id));
	const remaining = [...segments];
	const ordered: T[] = [];
	let progress = true;
	while (progress && remaining.length > 0) {
		progress = false;
		for (let index = 0; index < remaining.length; ) {
			const segment = remaining[index];
			const blocked =
				segment.parentId != null &&
				ids.has(segment.parentId) &&
				segment.parentId !== segment.id;
			if (blocked && !ordered.some((candidate) => candidate.id === segment.parentId)) {
				index += 1;
				continue;
			}
			ordered.push(segment);
			remaining.splice(index, 1);
			progress = true;
		}
	}
	return [...ordered, ...remaining];
}
