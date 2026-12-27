import { Data, Schema } from "effect";

import {
	EdgeSchema,
	NodeSchema,
	PropositionTripleSchema,
} from "@/features/learner-map/lib/comparator";
import { GoalMapNotFoundError } from "@/lib/errors";
import { groupConfigForStudyGroup } from "@/lib/study-group-config";
import { NonEmpty } from "@/lib/validation-schemas";

export const GetAnalyticsForAssignmentInput = Schema.Struct({
	assignmentId: NonEmpty("Assignment ID"),
});

export type GetAnalyticsForAssignmentInput = typeof GetAnalyticsForAssignmentInput.Type;

export const GetLearnerMapForAnalyticsInput = Schema.Struct({
	learnerMapId: NonEmpty("Learner map ID"),
});

export type GetLearnerMapForAnalyticsInput = typeof GetLearnerMapForAnalyticsInput.Type;

export const GetMultipleLearnerMapsInput = Schema.Struct({
	learnerMapIds: Schema.Array(NonEmpty("Learner map ID")),
});

export type GetMultipleLearnerMapsInput = typeof GetMultipleLearnerMapsInput.Type;

export const GetLearnerSummaryTextInput = Schema.Struct({
	learnerMapId: NonEmpty("Learner map ID"),
});

export type GetLearnerSummaryTextInput = typeof GetLearnerSummaryTextInput.Type;

export const MapStatusSchema = Schema.Union(
	Schema.Literal("draft"),
	Schema.Literal("submitted"),
	Schema.Literal("graded"),
);

export const ExportAnalyticsDataInput = Schema.Struct({
	analytics: Schema.Any,
	format: Schema.Union(
		Schema.Literal("csv"),
		Schema.Literal("json"),
		Schema.Literal("prepost"),
		Schema.Literal("anonymous"),
	),
});

export type ExportAnalyticsDataInput = typeof ExportAnalyticsDataInput.Type;

export const PerLinkDiagnosisSchema = Schema.Struct({
	correct: Schema.optional(Schema.Array(PropositionTripleSchema)),
	missing: Schema.optional(Schema.Array(PropositionTripleSchema)),
	excessive: Schema.optional(Schema.Array(PropositionTripleSchema)),
	totalGoalPropositions: Schema.optional(Schema.Number),
});

export type PerLinkDiagnosis = typeof PerLinkDiagnosisSchema.Type;

class AssignmentNotFoundError extends Data.TaggedError("AssignmentNotFoundError")<{
	readonly assignmentId: string;
}> {}

class LearnerMapNotFoundError extends Data.TaggedError("LearnerMapNotFoundError")<{
	readonly learnerMapId: string;
}> {}

export const TeacherAssignmentSchema = Schema.Struct({
	id: Schema.String,
	title: Schema.String,
	goalMapId: Schema.String,
	goalMapTitle: Schema.optional(Schema.String),
	kitId: Schema.optional(Schema.String),
	totalSubmissions: Schema.Number,
	avgScore: Schema.optional(Schema.Number),
	createdAt: Schema.Number,
	dueAt: Schema.NullOr(Schema.Number),
	requiredTests: Schema.optional(
		Schema.Array(Schema.Literal("pre_test", "post_test", "delayed_test")),
	),
});

export type TeacherAssignment = typeof TeacherAssignmentSchema.Type;

export const LearnerAnalyticsSchema = Schema.Struct({
	userId: Schema.String,
	userName: Schema.String,
	userEmail: Schema.String,
	studentId: Schema.NullOr(Schema.String),
	learnerMapId: Schema.String,
	studyGroup: Schema.optional(
		Schema.Union(Schema.Literal("experiment"), Schema.Literal("control")),
	),
	condition: Schema.optional(
		Schema.Union(Schema.Literal("concept_map"), Schema.Literal("summarizing")),
	),
	status: MapStatusSchema,
	// Percentage (0-100). Diagnosis rows store a 0-1 ratio; the analytics
	// query converts it once so every consumer and export shares the scale.
	score: Schema.NullOr(Schema.Number),
	attempt: Schema.Number,
	submittedAt: Schema.NullOr(Schema.Number),
	mapBuildDurationSeconds: Schema.NullOr(Schema.Number),
	correct: Schema.Number,
	missing: Schema.Number,
	excessive: Schema.Number,
	totalGoalPropositions: Schema.Number,
	preTestRaw: Schema.NullOr(Schema.Number),
	preTestTotal: Schema.NullOr(Schema.Number),
	preTestScore: Schema.NullOr(Schema.Number),
	preTestDurationSeconds: Schema.NullOr(Schema.Number),
	postTestRaw: Schema.NullOr(Schema.Number),
	postTestTotal: Schema.NullOr(Schema.Number),
	postTestScore: Schema.NullOr(Schema.Number),
	postTestDurationSeconds: Schema.NullOr(Schema.Number),
	delayedPostTestRaw: Schema.NullOr(Schema.Number),
	delayedPostTestTotal: Schema.NullOr(Schema.Number),
	delayedPostTestScore: Schema.NullOr(Schema.Number),
	delayedPostTestDurationSeconds: Schema.NullOr(Schema.Number),
	// Perception (questionnaire) mean and TAM construct means (Likert 1-5).
	questionnaireMean: Schema.NullOr(Schema.Number),
	questionnaireLikertCount: Schema.NullOr(Schema.Number),
	tamMean: Schema.NullOr(Schema.Number),
	tamPuMean: Schema.NullOr(Schema.Number),
	tamPeouMean: Schema.NullOr(Schema.Number),
	// Segmentation treatment applied to this learner plus how they used it:
	// distinct segments opened and total time logged on segments. The
	// configuration fields name the design this attempt worked through; "Full"
	// has no segments, and a legacy attempt without a recorded design keeps a
	// null name so it is never pooled silently.
	segmentConfigId: Schema.NullOr(Schema.String),
	segmentConfigName: Schema.NullOr(Schema.String),
	configSelection: Schema.NullOr(
		Schema.Union(Schema.Literal("full"), Schema.Literal("pinned"), Schema.Literal("chosen")),
	),
	configChosenAt: Schema.NullOr(Schema.Number),
	segmentsVisited: Schema.Number,
	segmentTimeSeconds: Schema.NullOr(Schema.Number),
});

export type LearnerAnalytics = typeof LearnerAnalyticsSchema.Type;

/** One row of the by-configuration aggregate on the metrics page. */
export type ConfigurationBreakdownRow = {
	key: string;
	configId: string | null;
	configName: string | null;
	label: string;
	learners: number;
	submitted: number;
	avgScore: number | null;
	segmentsVisited: number;
	segmentTimeSeconds: number;
};

export type LearnerMapDiagnosis = {
	learnerMapId: string;
	score: number | null;
	perLink: unknown;
	createdAt: Date;
};

/** Comparator scores are ratios (0-1); analytics reports them as percentages. */
export function scoreToPercent(score: number | null): number | null {
	if (score === null) return null;
	return Math.round(score * 10000) / 100;
}

/**
 * Study group maps to the experimental condition used in thesis tables. An
 * assignment that maps a group to a segmentation configuration makes both
 * groups build the concept map.
 */
export function conditionForStudyGroup(
	studyGroup: string | null | undefined,
	groupConfigIds?: unknown,
): "concept_map" | "summarizing" | "" {
	if (groupConfigForStudyGroup(groupConfigIds, studyGroup)) return "concept_map";
	if (studyGroup === "experiment") return "concept_map";
	if (studyGroup === "control") return "summarizing";
	return "";
}

export type LikertSummary = {
	mean: number | null;
	puMean: number | null;
	peouMean: number | null;
	count: number;
};

/**
 * Average Likert answers in question order. When splitConstructs is true the
 * ordered items are split in half for the TAM constructs (PU then PEoU).
 */
export function summarizeLikertAnswers(
	questionIds: readonly string[],
	answers: Readonly<Record<string, unknown>>,
	options: { splitConstructs?: boolean } = {},
): LikertSummary {
	const answered = questionIds.map((questionId) => {
		const raw = answers[questionId];
		if (raw === null || raw === undefined || raw === "") return null;
		const num = Number(raw);
		return Number.isFinite(num) && num > 0 ? num : null;
	});
	const values = answered.filter((value): value is number => value !== null);
	const average = (nums: readonly number[]) =>
		nums.length > 0 ? nums.reduce((sum, value) => sum + value, 0) / nums.length : null;
	const mean = average(values);
	if (!options.splitConstructs) {
		return { mean, puMean: null, peouMean: null, count: values.length };
	}
	const splitAt = Math.ceil(questionIds.length / 2);
	const firstHalf = answered.slice(0, splitAt).filter((value): value is number => value !== null);
	const secondHalf = answered.slice(splitAt).filter((value): value is number => value !== null);
	return {
		mean,
		puMean: average(firstHalf),
		peouMean: average(secondHalf),
		count: values.length,
	};
}

/**
 * One diagnosis per learner map, newest first. A learner map can accumulate
 * several diagnosis rows (for example after a re-grade), so joining the table
 * directly would multiply the learner in every analytics aggregate.
 */
export function latestDiagnosisByLearnerMap(
	rows: readonly LearnerMapDiagnosis[],
): Map<string, LearnerMapDiagnosis> {
	const latest = new Map<string, LearnerMapDiagnosis>();
	for (const row of rows) {
		const current = latest.get(row.learnerMapId);
		if (!current || row.createdAt.getTime() > current.createdAt.getTime()) {
			latest.set(row.learnerMapId, row);
		}
	}
	return latest;
}

/** Human label for an attempt's treatment; legacy attempts are not pooled. */
export function configurationLabel(
	learner: Pick<LearnerAnalytics, "segmentConfigId" | "segmentConfigName" | "configSelection">,
): string {
	if (learner.segmentConfigName) return learner.segmentConfigName;
	if (learner.configSelection === "full") return "Full";
	return "Unrecorded (legacy)";
}

/**
 * Group learners by the configuration they actually worked through, so a
 * comparison never mixes designs without saying so. Learners with no recorded
 * design stay in their own "Unrecorded (legacy)" row.
 */
export function summarizeLearnersByConfiguration(
	learners: readonly LearnerAnalytics[],
): ConfigurationBreakdownRow[] {
	const groups = new Map<
		string,
		{ row: ConfigurationBreakdownRow; scoreSum: number; scored: number }
	>();
	for (const learner of learners) {
		const key =
			learner.segmentConfigId ?? (learner.configSelection === "full" ? "full" : "unrecorded");
		const entry = groups.get(key) ?? {
			row: {
				key,
				configId: learner.segmentConfigId,
				configName: learner.segmentConfigName,
				label: configurationLabel(learner),
				learners: 0,
				submitted: 0,
				avgScore: null,
				segmentsVisited: 0,
				segmentTimeSeconds: 0,
			},
			scoreSum: 0,
			scored: 0,
		};
		entry.row.learners += 1;
		if (learner.status !== "draft") entry.row.submitted += 1;
		entry.row.segmentsVisited += learner.segmentsVisited;
		entry.row.segmentTimeSeconds += learner.segmentTimeSeconds ?? 0;
		if (learner.status !== "draft" && learner.score !== null) {
			entry.scoreSum += learner.score;
			entry.scored += 1;
			entry.row.avgScore = entry.scoreSum / entry.scored;
		}
		groups.set(key, entry);
	}
	return Array.from(groups.values())
		.map((entry) => entry.row)
		.sort((a, b) => a.label.localeCompare(b.label));
}

export const GoalMapDirectionSchema = Schema.Union(
	Schema.Literal("bi"),
	Schema.Literal("uni"),
	Schema.Literal("multi"),
);

export const GoalMapSchema = Schema.Struct({
	id: Schema.String,
	title: Schema.String,
	nodes: Schema.Array(NodeSchema),
	edges: Schema.Array(EdgeSchema),
	direction: GoalMapDirectionSchema,
});

export const AssignmentSummarySchema = Schema.Struct({
	totalLearners: Schema.Number,
	submittedCount: Schema.Number,
	draftCount: Schema.Number,
	avgScore: Schema.NullOr(Schema.Number),
	medianScore: Schema.NullOr(Schema.Number),
	highestScore: Schema.NullOr(Schema.Number),
	lowestScore: Schema.NullOr(Schema.Number),
});

export const NotStartedLearnerSchema = Schema.extend(
	Schema.partial(
		LearnerAnalyticsSchema.pick(
			"preTestRaw",
			"preTestTotal",
			"preTestScore",
			"preTestDurationSeconds",
			"postTestRaw",
			"postTestTotal",
			"postTestScore",
			"postTestDurationSeconds",
			"delayedPostTestRaw",
			"delayedPostTestTotal",
			"delayedPostTestScore",
			"delayedPostTestDurationSeconds",
			"questionnaireMean",
			"questionnaireLikertCount",
			"tamMean",
			"tamPuMean",
			"tamPeouMean",
			"segmentConfigId",
			"segmentConfigName",
		),
	),
	Schema.Struct({
		hasParticipation: Schema.optional(Schema.Boolean),
		userId: Schema.String,
		userName: Schema.String,
		userEmail: Schema.String,
		studentId: Schema.NullOr(Schema.String),
		studyGroup: Schema.optional(
			Schema.NullOr(Schema.Union(Schema.Literal("experiment"), Schema.Literal("control"))),
		),
		condition: Schema.optional(
			Schema.Union(
				Schema.Literal("concept_map"),
				Schema.Literal("summarizing"),
				Schema.Literal(""),
			),
		),
	}),
);

export type NotStartedLearner = typeof NotStartedLearnerSchema.Type;

export const AssignmentAnalyticsSchema = Schema.Struct({
	assignment: TeacherAssignmentSchema,
	goalMap: GoalMapSchema,
	learners: Schema.Array(LearnerAnalyticsSchema),
	// Historical field name: no map does not mean no form participation.
	notStartedLearners: Schema.optional(Schema.Array(NotStartedLearnerSchema)),
	summary: AssignmentSummarySchema,
});

export type AssignmentAnalytics = typeof AssignmentAnalyticsSchema.Type;

/** One participant outcome across all attempts, including learners with forms only. */
export function analyticsParticipants(data: AssignmentAnalytics) {
	const byUser = new Map<string, LearnerAnalytics[]>();
	for (const map of data.learners) {
		const attempts = byUser.get(map.userId) ?? [];
		attempts.push(map);
		byUser.set(map.userId, attempts);
	}
	const overdue = data.assignment.dueAt != null && Date.now() > data.assignment.dueAt;
	const required = data.assignment.requiredTests ?? ["pre_test", "post_test"];
	const participants = [
		...Array.from(byUser.values(), (attempts) => attempts[0]),
		...(data.notStartedLearners ?? []),
	];
	return participants.map((participant) => {
		const attempts = byUser.get(participant.userId) ?? [];
		const sorted = [...attempts].sort((a, b) => b.attempt - a.attempt);
		const final = sorted.find((map) => map.status !== "draft");
		// Responses belong to the participant. Older exports may only carry
		// them on an earlier attempt, even when a newer draft exists.
		const results = sorted.length ? sorted : [participant];
		const learner = results[0];
		const pre = results.find((row) => row.preTestScore != null) ?? learner;
		const post = results.find((row) => row.postTestScore != null) ?? learner;
		const delayed = results.find((row) => row.delayedPostTestScore != null) ?? learner;
		const started =
			attempts.length > 0 ||
			("hasParticipation" in participant && participant.hasParticipation) ||
			[
				pre.preTestScore,
				post.postTestScore,
				delayed.delayedPostTestScore,
				learner.questionnaireMean,
				learner.tamMean,
			].some((value) => value != null);
		const missing = [];
		if (!final) missing.push("missing_map");
		if (required.includes("pre_test") && pre.preTestScore == null)
			missing.push("missing_pre_test");
		if (required.includes("post_test") && post.postTestScore == null)
			missing.push("missing_post_test");
		if (required.includes("delayed_test") && delayed.delayedPostTestScore == null)
			missing.push("missing_delayed_test");
		if (overdue && started && missing.some((item) => item !== "missing_delayed_test"))
			missing.push("possible_dropout");
		const completeness = !started ? "not_started" : missing.join("; ") || "complete";
		return {
			learner,
			attempts,
			final,
			latest: sorted.at(0),
			pre,
			post,
			delayed,
			completeness,
			noMapStatus: started ? "no_map" : "not_started",
		};
	});
}

export function analyticsRows(data: AssignmentAnalytics) {
	return analyticsParticipants(data).flatMap((participant) => {
		const maps = participant.attempts.length ? participant.attempts : [null];
		return maps.map((map) => ({
			...participant,
			map,
			status: map?.status ?? participant.noMapStatus,
		}));
	});
}

export const LearnerMapSchema = Schema.Struct({
	id: Schema.String,
	userId: Schema.String,
	userName: Schema.String,
	status: MapStatusSchema,
	attempt: Schema.Number,
	submittedAt: Schema.optional(Schema.Number),
	nodes: Schema.Array(NodeSchema),
	edges: Schema.Array(EdgeSchema),
});

export const DiagnosisResultSchema = Schema.Struct({
	correct: Schema.optional(Schema.Array(PropositionTripleSchema)),
	missing: Schema.optional(Schema.Array(PropositionTripleSchema)),
	excessive: Schema.optional(Schema.Array(PropositionTripleSchema)),
	totalGoalPropositions: Schema.optional(Schema.Number),
});

export const EdgeClassificationSchema = Schema.Struct({
	edge: EdgeSchema,
	type: Schema.Union(
		Schema.Literal("correct"),
		Schema.Literal("missing"),
		Schema.Literal("excessive"),
		Schema.Literal("neutral"),
	),
});

export const LearnerMapDetailsSchema = Schema.Struct({
	learnerMap: LearnerMapSchema,
	goalMap: GoalMapSchema,
	diagnosis: DiagnosisResultSchema,
	edgeClassifications: Schema.Array(EdgeClassificationSchema),
});

export type LearnerMapDetails = typeof LearnerMapDetailsSchema.Type;

export const LearnerSummaryTextSchema = Schema.Struct({
	learnerMapId: Schema.String,
	learnerId: Schema.String,
	learnerName: Schema.String,
	status: MapStatusSchema,
	submittedAt: Schema.NullOr(Schema.Number),
	controlText: Schema.NullOr(Schema.String),
});

export type LearnerSummaryText = typeof LearnerSummaryTextSchema.Type;

export const ExportResultSchema = Schema.Struct({
	filename: Schema.String,
	data: Schema.String,
	contentType: Schema.Union(Schema.Literal("text/csv"), Schema.Literal("application/json")),
});

export type ExportResult = typeof ExportResultSchema.Type;

export { AssignmentNotFoundError, GoalMapNotFoundError, LearnerMapNotFoundError };
