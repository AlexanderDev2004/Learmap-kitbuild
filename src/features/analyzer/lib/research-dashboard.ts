import {
	analyticsParticipants,
	type AssignmentAnalytics,
	configurationLabel,
} from "./analytics-service.shared";

export type ResearchGroupKey = "control" | "experiment" | "unassigned";
export type CompletenessCategory = "complete" | "incomplete" | "not_started" | "possible_dropout";

export type ResearchParticipant = {
	userId: string;
	group: ResearchGroupKey;
	segmentation: string;
	status: string;
	attempts: number;
	hasFinalMap: boolean;
	mapScore: number | null;
	mapCorrect: number | null;
	mapMissing: number | null;
	mapExcessive: number | null;
	totalGoalPropositions: number | null;
	mapBuildDurationSeconds: number | null;
	segmentsVisited: number | null;
	segmentTimeSeconds: number | null;
	preTestRaw: number | null;
	preTestTotal: number | null;
	preTestScore: number | null;
	preTestDurationSeconds: number | null;
	postTestRaw: number | null;
	postTestTotal: number | null;
	postTestScore: number | null;
	postTestDurationSeconds: number | null;
	delayedPostTestRaw: number | null;
	delayedPostTestTotal: number | null;
	delayedPostTestScore: number | null;
	delayedPostTestDurationSeconds: number | null;
	gain: number | null;
	normalizedGain: number | null;
	delayedGain: number | null;
	completeness: string;
	completenessCategory: CompletenessCategory;
	questionnaireMean: number | null;
	tamMean: number | null;
	tamPuMean: number | null;
	tamPeouMean: number | null;
};

export type ResearchGroupStats = {
	key: ResearchGroupKey;
	label: string;
	participants: number;
	complete: number;
	incomplete: number;
	notStarted: number;
	possibleDropout: number;
	preTestCount: number;
	postTestCount: number;
	gainCount: number;
	mapScoreCount: number;
	avgPreTest: number | null;
	avgPostTest: number | null;
	avgDelayedPostTest: number | null;
	avgGain: number | null;
	avgNormalizedGain: number | null;
	avgMapScore: number | null;
	avgMapBuildDurationSeconds: number | null;
	avgPreTestDurationSeconds: number | null;
	avgPostTestDurationSeconds: number | null;
	avgDelayedPostTestDurationSeconds: number | null;
	avgSegmentTimeSeconds: number | null;
	avgSegmentsVisited: number | null;
};

export type DistributionRow = Record<ResearchGroupKey, number> & {
	key: string;
	label: string;
};

export type PrePostRow = {
	group: ResearchGroupKey;
	label: string;
	preTest: number | null;
	postTest: number | null;
	preTestCount: number;
	postTestCount: number;
};

export type DurationRow = {
	group: ResearchGroupKey;
	label: string;
	preTest: number | null;
	mapBuild: number | null;
	postTest: number | null;
	delayed: number | null;
	segmentTime: number | null;
};

export type SegmentationStatRow = {
	key: string;
	label: string;
	participants: number;
	scored: number;
	avgMapScore: number | null;
	avgMapBuildDurationSeconds: number | null;
	avgSegmentTimeSeconds: number | null;
	avgSegmentsVisited: number | null;
};

export type ResearchDashboardData = {
	participants: ResearchParticipant[];
	groups: ResearchGroupStats[];
	prePostData: PrePostRow[];
	gainDistribution: DistributionRow[];
	normalizedGainDistribution: DistributionRow[];
	segmentationStats: SegmentationStatRow[];
	durationData: DurationRow[];
	totalParticipants: number;
	complete: number;
	incomplete: number;
	notStarted: number;
	possibleDropout: number;
	hasPrePostData: boolean;
	hasGainData: boolean;
	hasNormalizedGainData: boolean;
	hasMapData: boolean;
	hasDurationData: boolean;
};

export const RESEARCH_GROUPS: ReadonlyArray<{ key: ResearchGroupKey; label: string }> = [
	{ key: "control", label: "Control" },
	{ key: "experiment", label: "Experiment" },
	{ key: "unassigned", label: "Unassigned" },
];

const GAIN_BUCKETS = [
	{ key: "negative", label: "< 0" },
	{ key: "0-19", label: "0–19" },
	{ key: "20-39", label: "20–39" },
	{ key: "40-59", label: "40–59" },
	{ key: "60+", label: "60+" },
] as const;

const NORMALIZED_GAIN_CATEGORIES = [
	{ key: "negative", label: "Negative" },
	{ key: "low", label: "Low" },
	{ key: "medium", label: "Medium" },
	{ key: "high", label: "High" },
	{ key: "na", label: "N/A" },
] as const;

function numberOrNull(value: unknown): number | null {
	return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function average(values: readonly (number | null)[]): number | null {
	const nums = values.filter((value): value is number => value !== null);
	if (nums.length === 0) return null;
	return nums.reduce((sum, value) => sum + value, 0) / nums.length;
}

function round(value: number, digits: number): number {
	return Number(value.toFixed(digits));
}

export function groupKeyForStudyGroup(studyGroup: string | null | undefined): ResearchGroupKey {
	if (studyGroup === "control" || studyGroup === "experiment") return studyGroup;
	return "unassigned";
}

export function completenessCategory(completeness: string): CompletenessCategory {
	if (completeness === "complete") return "complete";
	if (completeness === "not_started") return "not_started";
	if (completeness.includes("possible_dropout")) return "possible_dropout";
	return "incomplete";
}

/** One research participant, derived from the same one-row-per-student model as exports. */
export function researchParticipants(data: AssignmentAnalytics): ResearchParticipant[] {
	return analyticsParticipants(data).map(
		({ learner, attempts, final, pre, post, delayed, completeness, noMapStatus }) => {
			const group = groupKeyForStudyGroup(learner.studyGroup);
			const isConceptMap = learner.condition !== "summarizing";
			const hasFinalMap = !!final && isConceptMap;
			const preScore = numberOrNull(pre.preTestScore);
			const postScore = numberOrNull(post.postTestScore);
			const delayedScore = numberOrNull(delayed.delayedPostTestScore);
			const gain =
				preScore !== null && postScore !== null ? round(postScore - preScore, 2) : null;
			const normalizedGain =
				gain !== null && preScore !== null && preScore < 100
					? round(gain / (100 - preScore), 4)
					: null;
			const segmentation =
				learner.condition === "summarizing"
					? "Summarizing"
					: final
						? configurationLabel(final)
						: (learner.segmentConfigName ?? "");
			return {
				userId: learner.userId,
				group,
				segmentation,
				status: final?.status ?? noMapStatus,
				attempts: attempts.length,
				hasFinalMap,
				mapScore: hasFinalMap ? numberOrNull(final.score) : null,
				mapCorrect: hasFinalMap ? numberOrNull(final.correct) : null,
				mapMissing: hasFinalMap ? numberOrNull(final.missing) : null,
				mapExcessive: hasFinalMap ? numberOrNull(final.excessive) : null,
				totalGoalPropositions: hasFinalMap
					? numberOrNull(final.totalGoalPropositions)
					: null,
				mapBuildDurationSeconds: hasFinalMap
					? numberOrNull(final.mapBuildDurationSeconds)
					: null,
				segmentsVisited: hasFinalMap ? numberOrNull(final.segmentsVisited) : null,
				segmentTimeSeconds: hasFinalMap ? numberOrNull(final.segmentTimeSeconds) : null,
				preTestRaw: numberOrNull(pre.preTestRaw),
				preTestTotal: numberOrNull(pre.preTestTotal),
				preTestScore: preScore,
				preTestDurationSeconds: numberOrNull(pre.preTestDurationSeconds),
				postTestRaw: numberOrNull(post.postTestRaw),
				postTestTotal: numberOrNull(post.postTestTotal),
				postTestScore: postScore,
				postTestDurationSeconds: numberOrNull(post.postTestDurationSeconds),
				delayedPostTestRaw: numberOrNull(delayed.delayedPostTestRaw),
				delayedPostTestTotal: numberOrNull(delayed.delayedPostTestTotal),
				delayedPostTestScore: delayedScore,
				delayedPostTestDurationSeconds: numberOrNull(
					delayed.delayedPostTestDurationSeconds,
				),
				gain,
				normalizedGain,
				delayedGain:
					preScore !== null && delayedScore !== null
						? round(delayedScore - preScore, 2)
						: null,
				completeness,
				completenessCategory: completenessCategory(completeness),
				questionnaireMean: numberOrNull(learner.questionnaireMean),
				tamMean: numberOrNull(learner.tamMean),
				tamPuMean: numberOrNull(learner.tamPuMean),
				tamPeouMean: numberOrNull(learner.tamPeouMean),
			};
		},
	);
}

function emptyGroupCounts(): Record<ResearchGroupKey, number> {
	return { control: 0, experiment: 0, unassigned: 0 };
}

function groupStatsFor(
	key: ResearchGroupKey,
	label: string,
	participants: readonly ResearchParticipant[],
): ResearchGroupStats {
	const members = participants.filter((participant) => participant.group === key);
	const preScores = members.map((participant) => participant.preTestScore);
	const postScores = members.map((participant) => participant.postTestScore);
	const gains = members.map((participant) => participant.gain);
	const normalizedGains = members.map((participant) => participant.normalizedGain);
	const mapScores = members.map((participant) => participant.mapScore);
	const preDurations = members.map((participant) => participant.preTestDurationSeconds);
	const postDurations = members.map((participant) => participant.postTestDurationSeconds);
	const delayedDurations = members.map(
		(participant) => participant.delayedPostTestDurationSeconds,
	);
	const mapDurations = members.map((participant) => participant.mapBuildDurationSeconds);
	const segmentDurations = members.map((participant) => participant.segmentTimeSeconds);
	const segmentsVisited = members.map((participant) => participant.segmentsVisited);
	return {
		key,
		label,
		participants: members.length,
		complete: members.filter((participant) => participant.completenessCategory === "complete")
			.length,
		incomplete: members.filter(
			(participant) => participant.completenessCategory === "incomplete",
		).length,
		notStarted: members.filter(
			(participant) => participant.completenessCategory === "not_started",
		).length,
		possibleDropout: members.filter(
			(participant) => participant.completenessCategory === "possible_dropout",
		).length,
		preTestCount: preScores.filter((value) => value !== null).length,
		postTestCount: postScores.filter((value) => value !== null).length,
		gainCount: gains.filter((value) => value !== null).length,
		mapScoreCount: mapScores.filter((value) => value !== null).length,
		avgPreTest: average(preScores),
		avgPostTest: average(postScores),
		avgDelayedPostTest: average(members.map((participant) => participant.delayedPostTestScore)),
		avgGain: average(gains),
		avgNormalizedGain: average(normalizedGains),
		avgMapScore: average(mapScores),
		avgMapBuildDurationSeconds: average(mapDurations),
		avgPreTestDurationSeconds: average(preDurations),
		avgPostTestDurationSeconds: average(postDurations),
		avgDelayedPostTestDurationSeconds: average(delayedDurations),
		avgSegmentTimeSeconds: average(segmentDurations),
		avgSegmentsVisited: average(segmentsVisited),
	};
}

function gainBucketKey(gain: number): string {
	if (gain < 0) return "negative";
	if (gain < 20) return "0-19";
	if (gain < 40) return "20-39";
	if (gain < 60) return "40-59";
	return "60+";
}

function normalizedGainCategoryKey(normalizedGain: number | null): string {
	if (normalizedGain === null) return "na";
	if (normalizedGain < 0) return "negative";
	if (normalizedGain < 0.3) return "low";
	if (normalizedGain <= 0.7) return "medium";
	return "high";
}

export function summarizeResearchDashboard(data: AssignmentAnalytics): ResearchDashboardData {
	const participants = researchParticipants(data);
	const hasUnassigned = participants.some((participant) => participant.group === "unassigned");
	const groups = RESEARCH_GROUPS.filter(
		(group) => group.key !== "unassigned" || hasUnassigned,
	).map((group) => groupStatsFor(group.key, group.label, participants));

	const prePostData: PrePostRow[] = groups.map((group) => ({
		group: group.key,
		label: group.label,
		preTest: group.avgPreTest,
		postTest: group.avgPostTest,
		preTestCount: group.preTestCount,
		postTestCount: group.postTestCount,
	}));

	const gainDistribution: DistributionRow[] = GAIN_BUCKETS.map((bucket) => ({
		key: bucket.key,
		label: bucket.label,
		...emptyGroupCounts(),
	}));
	const normalizedGainDistribution: DistributionRow[] = NORMALIZED_GAIN_CATEGORIES.map(
		(category) => ({ key: category.key, label: category.label, ...emptyGroupCounts() }),
	);
	for (const participant of participants) {
		const gain = participant.gain;
		if (gain !== null) {
			const row = gainDistribution.find((item) => item.key === gainBucketKey(gain));
			if (row) row[participant.group] += 1;
		}
		const nGainRow = normalizedGainDistribution.find(
			(item) => item.key === normalizedGainCategoryKey(participant.normalizedGain),
		);
		if (nGainRow) nGainRow[participant.group] += 1;
	}

	const segmentationMap = new Map<
		string,
		{
			key: string;
			label: string;
			participants: number;
			scores: (number | null)[];
			mapDurations: (number | null)[];
			segmentDurations: (number | null)[];
			segments: (number | null)[];
		}
	>();
	for (const participant of participants) {
		if (!participant.hasFinalMap) continue;
		const label = participant.segmentation || "Unrecorded (legacy)";
		const entry = segmentationMap.get(label) ?? {
			key: label,
			label,
			participants: 0,
			scores: [],
			mapDurations: [],
			segmentDurations: [],
			segments: [],
		};
		entry.participants += 1;
		entry.scores.push(participant.mapScore);
		entry.mapDurations.push(participant.mapBuildDurationSeconds);
		entry.segmentDurations.push(participant.segmentTimeSeconds);
		entry.segments.push(participant.segmentsVisited);
		segmentationMap.set(label, entry);
	}
	const segmentationStats: SegmentationStatRow[] = Array.from(segmentationMap.values())
		.map((entry) => ({
			key: entry.key,
			label: entry.label,
			participants: entry.participants,
			scored: entry.scores.filter((score) => score !== null).length,
			avgMapScore: average(entry.scores),
			avgMapBuildDurationSeconds: average(entry.mapDurations),
			avgSegmentTimeSeconds: average(entry.segmentDurations),
			avgSegmentsVisited: average(entry.segments),
		}))
		.sort((a, b) => a.label.localeCompare(b.label));

	const durationData: DurationRow[] = groups.map((group) => ({
		group: group.key,
		label: group.label,
		preTest: group.avgPreTestDurationSeconds,
		mapBuild: group.avgMapBuildDurationSeconds,
		postTest: group.avgPostTestDurationSeconds,
		delayed: group.avgDelayedPostTestDurationSeconds,
		segmentTime: group.avgSegmentTimeSeconds,
	}));

	return {
		participants,
		groups,
		prePostData,
		gainDistribution,
		normalizedGainDistribution,
		segmentationStats,
		durationData,
		totalParticipants: participants.length,
		complete: participants.filter((p) => p.completenessCategory === "complete").length,
		incomplete: participants.filter((p) => p.completenessCategory === "incomplete").length,
		notStarted: participants.filter((p) => p.completenessCategory === "not_started").length,
		possibleDropout: participants.filter((p) => p.completenessCategory === "possible_dropout")
			.length,
		hasPrePostData: prePostData.some((row) => row.preTest !== null || row.postTest !== null),
		hasGainData: gainDistribution.some(
			(row) => row.control + row.experiment + row.unassigned > 0,
		),
		hasNormalizedGainData: normalizedGainDistribution.some(
			(row) => row.key !== "na" && row.control + row.experiment + row.unassigned > 0,
		),
		hasMapData: segmentationStats.length > 0,
		hasDurationData: durationData.some((row) =>
			[row.preTest, row.mapBuild, row.postTest, row.delayed, row.segmentTime].some(
				(value) => value !== null,
			),
		),
	};
}
