import { compareMaps, type Edge, type Node } from "@/features/learner-map/lib/comparator";

/**
 * Per-segment diagnosis for the Analyzer: a segment frame gets a verdict
 * (Benar / Sebagian / Missing) derived from the same label-based proposition
 * comparison the app already uses for scoring, so these badges never disagree
 * with the global score. A goal proposition belongs to a segment when both of
 * its concept endpoints are members of that segment; learner propositions not
 * in the goal map are counted as "excessive" inside the segment their
 * endpoints belong to.
 */
export type SegmentVerdictTone = "correct" | "partial" | "missing" | "none";

export interface SegmentVerdict {
	segmentId: string;
	correct: number;
	missing: number;
	excessive: number;
	total: number;
	tone: SegmentVerdictTone;
}

type SegmentLike = {
	id: string;
	nodeIds: string[];
	orderIndex?: number;
	parentId?: string | null;
};

export function computeSegmentVerdicts(
	goalNodes: ReadonlyArray<Node>,
	goalEdges: ReadonlyArray<Edge>,
	learnerNodes: ReadonlyArray<Node>,
	learnerEdges: ReadonlyArray<Edge>,
	segments: ReadonlyArray<SegmentLike>,
): Map<string, SegmentVerdict> {
	const diagnosis = compareMaps(goalNodes, goalEdges, learnerNodes, learnerEdges);

	// Goal node -> segment memberships (a concept may belong to several
	// segments, e.g. the root of a cumulative depth-topic segmentation).
	const segmentsByGoalId = new Map<string, Set<string>>();
	for (const segment of segments) {
		for (const nodeId of segment.nodeIds) {
			const membership = segmentsByGoalId.get(nodeId) ?? new Set<string>();
			membership.add(segment.id);
			segmentsByGoalId.set(nodeId, membership);
		}
	}

	// Cumulative segments overlap, so a proposition would belong to every
	// later segment as well. Rank segments by their order and count a
	// proposition only in the first segment where both endpoints exist: the
	// layer where the proposition first becomes buildable. Nested segments are
	// exempt: a parent and its child are separate views, so a proposition in
	// the child counts for both instead of the parent hiding the child.
	const rankById = new Map<string, number>();
	segments
		.map((segment, index) => ({ segment, rank: segment.orderIndex ?? index }))
		.sort((a, b) => a.rank - b.rank)
		.forEach((entry, index) => rankById.set(entry.segment.id, index));

	const parentById = new Map<string, string | null>();
	for (const segment of segments) {
		if (segment.parentId) parentById.set(segment.id, segment.parentId);
	}
	const isAncestor = (ancestorId: string, descendantId: string): boolean => {
		let current = parentById.get(descendantId) ?? null;
		const seen = new Set<string>();
		while (current && !seen.has(current)) {
			if (current === ancestorId) return true;
			seen.add(current);
			current = parentById.get(current) ?? null;
		}
		return false;
	};
	const nestedWith = (a: string, b: string) => isAncestor(a, b) || isAncestor(b, a);

	const sharedSegments = (
		source: Set<string> | undefined,
		target: Set<string> | undefined,
	): string[] => {
		if (!source || !target) return [];
		const shared: string[] = [];
		for (const segmentId of source) {
			if (target.has(segmentId)) shared.push(segmentId);
		}
		return shared.filter((segmentId) => {
			const rank = rankById.get(segmentId) ?? Number.POSITIVE_INFINITY;
			return !shared.some((other) => {
				if (other === segmentId) return false;
				const otherRank = rankById.get(other) ?? Number.POSITIVE_INFINITY;
				return otherRank < rank && !nestedWith(other, segmentId);
			});
		});
	};

	const result = new Map<string, SegmentVerdict>();
	const counts = new Map<string, { correct: number; missing: number; excessive: number }>();
	for (const segment of segments) {
		counts.set(segment.id, { correct: 0, missing: 0, excessive: 0 });
		result.set(segment.id, {
			segmentId: segment.id,
			correct: 0,
			missing: 0,
			excessive: 0,
			total: 0,
			tone: "none",
		});
	}

	const bump = (segmentId: string, key: "correct" | "missing" | "excessive") => {
		const entry = counts.get(segmentId);
		if (entry) entry[key] += 1;
	};

	// Goal propositions (correct + missing) count at the layer where both
	// endpoints first exist, and independently in nested child segments.
	for (const triple of diagnosis.correct) {
		for (const segmentId of sharedSegments(
			segmentsByGoalId.get(triple.sourceId),
			segmentsByGoalId.get(triple.targetId),
		)) {
			bump(segmentId, "correct");
		}
	}
	for (const triple of diagnosis.missing) {
		for (const segmentId of sharedSegments(
			segmentsByGoalId.get(triple.sourceId),
			segmentsByGoalId.get(triple.targetId),
		)) {
			bump(segmentId, "missing");
		}
	}

	// Learner propositions that are not in the goal map: join via node labels,
	// because learner node ids may differ from goal node ids.
	const labelOf = (nodes: ReadonlyArray<Node>) => {
		const map = new Map<string, string>();
		for (const node of nodes) {
			const data = node.data as Record<string, unknown> | undefined;
			const label =
				data && typeof data === "object" && "label" in data ? String(data.label) : node.id;
			map.set(node.id, label);
		}
		return map;
	};
	const goalLabels = labelOf(goalNodes);
	const learnerLabels = labelOf(learnerNodes);
	const segmentsByGoalLabel = new Map<string, Set<string>>();
	for (const [nodeId, label] of goalLabels) {
		const membership = segmentsByGoalId.get(nodeId);
		if (!membership) continue;
		const byLabel = segmentsByGoalLabel.get(label) ?? new Set<string>();
		for (const id of membership) byLabel.add(id);
		segmentsByGoalLabel.set(label, byLabel);
	}
	for (const triple of diagnosis.excessive) {
		const sourceLabel = learnerLabels.get(triple.sourceId);
		const targetLabel = learnerLabels.get(triple.targetId);
		if (!sourceLabel || !targetLabel) continue;
		const source = segmentsByGoalLabel.get(sourceLabel);
		const target = segmentsByGoalLabel.get(targetLabel);
		for (const segmentId of sharedSegments(source, target)) {
			bump(segmentId, "excessive");
		}
	}

	for (const segment of segments) {
		const entry = counts.get(segment.id);
		const verdict = result.get(segment.id);
		if (!entry || !verdict) continue;
		verdict.correct = entry.correct;
		verdict.missing = entry.missing;
		verdict.excessive = entry.excessive;
		verdict.total = entry.correct + entry.missing;
		if (verdict.total === 0) {
			verdict.tone = "none";
		} else if (entry.correct === verdict.total && entry.excessive === 0) {
			verdict.tone = "correct";
		} else if (entry.correct === 0) {
			verdict.tone = "missing";
		} else {
			verdict.tone = "partial";
		}
	}

	return result;
}

const TONE_LABEL: Record<SegmentVerdictTone, string> = {
	correct: "Benar",
	partial: "Sebagian",
	missing: "Missing",
	none: "Tidak dinilai",
};

export function formatSegmentVerdict(verdict: SegmentVerdict): string {
	if (verdict.tone === "none") return TONE_LABEL.none;
	const base = `${TONE_LABEL[verdict.tone]} ${verdict.correct}/${verdict.total}`;
	return verdict.excessive > 0 ? `${base} (+${verdict.excessive} berlebih)` : base;
}
