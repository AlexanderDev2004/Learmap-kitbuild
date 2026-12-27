import { Effect, Schema } from "effect";
import Papa from "papaparse";

import {
	analyticsParticipants,
	analyticsRows,
	type AssignmentAnalytics,
	conditionForStudyGroup,
	configurationLabel,
	ExportAnalyticsDataInput,
	ExportResultSchema,
} from "./analytics-service.shared";
import { researchParticipants } from "./research-dashboard";

const round = (value: number, digits: number) => Number(value.toFixed(digits));
const value = (v: number | string | null | undefined) => String(v ?? "");

/**
 * One row per student for the pre/post-test comparison: study group, the
 * segmentation they worked through, both test scores, the raw gain, and
 * Hake's normalized gain (post - pre) / (100 - pre). Scores are percentages.
 */
function buildPrePostGainCsv(analytics: AssignmentAnalytics): string {
	const header = [
		"UserID",
		"StudentID",
		"UserName",
		"UserEmail",
		"AssignmentTitle",
		"StudyGroup",
		"Segmentation",
		"Status",
		"Attempts",
		"FinalMapScore",
		"PreTestRaw",
		"PreTestTotal",
		"PreTestScore",
		"PostTestRaw",
		"PostTestTotal",
		"PostTestScore",
		"Gain",
		"NormalizedGain",
		"DelayedPostTestScore",
		"DelayedGain",
		"ParticipantCompleteness",
		"SegmentConfigID",
		"DelayedPostTestRaw",
		"DelayedPostTestTotal",
	];
	const rows: string[][] = [header];
	for (const {
		learner,
		attempts,
		final,
		latest,
		pre,
		post,
		delayed,
		completeness,
		noMapStatus,
	} of analyticsParticipants(analytics)) {
		const map = final ?? latest;
		const before = pre.preTestScore;
		const after = post.postTestScore;
		const followup = delayed.delayedPostTestScore;
		const gain = before != null && after != null ? after - before : null;
		const normalizedGain =
			gain !== null && before != null && before < 100
				? round(gain / (100 - before), 4)
				: null;
		rows.push([
			learner.userId,
			value(learner.studentId),
			learner.userName,
			learner.userEmail,
			analytics.assignment.title,
			value(learner.studyGroup),
			learner.condition === "summarizing"
				? "Summarizing"
				: map
					? configurationLabel(map)
					: value(learner.segmentConfigName),
			map?.status ?? noMapStatus,
			String(attempts.length),
			value(final?.score),
			value(pre.preTestRaw),
			value(pre.preTestTotal),
			value(before),
			value(post.postTestRaw),
			value(post.postTestTotal),
			value(after),
			value(gain == null ? null : round(gain, 2)),
			value(normalizedGain),
			value(followup),
			value(before != null && followup != null ? round(followup - before, 2) : null),
			completeness,
			value((map ?? learner).segmentConfigId),
			value(delayed.delayedPostTestRaw),
			value(delayed.delayedPostTestTotal),
		]);
	}
	return Papa.unparse(rows, { header: false });
}

/** One row per participant with no direct identifiers. Codes are sequential. */
function buildAnonymousResearchCsv(analytics: AssignmentAnalytics): string {
	const header = [
		"ParticipantCode",
		"AssignmentTitle",
		"StudyGroup",
		"Segmentation",
		"Status",
		"Attempts",
		"FinalMapScore",
		"MapCorrect",
		"MapMissing",
		"MapExcessive",
		"TotalGoalPropositions",
		"MapBuildDurationSeconds",
		"SegmentsVisited",
		"SegmentTimeSeconds",
		"PreTestRaw",
		"PreTestTotal",
		"PreTestScore",
		"PreTestDurationSeconds",
		"PostTestRaw",
		"PostTestTotal",
		"PostTestScore",
		"PostTestDurationSeconds",
		"DelayedPostTestRaw",
		"DelayedPostTestTotal",
		"DelayedPostTestScore",
		"DelayedPostTestDurationSeconds",
		"Gain",
		"NormalizedGain",
		"DelayedGain",
		"ParticipantCompleteness",
		"QuestionnaireMean",
		"TAMMean",
		"TAMPuMean",
		"TAMPeouMean",
	];
	const sorted = [...researchParticipants(analytics)].sort(
		(a, b) =>
			a.group.localeCompare(b.group) ||
			a.segmentation.localeCompare(b.segmentation) ||
			a.completeness.localeCompare(b.completeness) ||
			a.userId.localeCompare(b.userId),
	);
	const rows: string[][] = [header];
	for (const [index, participant] of sorted.entries()) {
		rows.push([
			`P${String(index + 1).padStart(3, "0")}`,
			analytics.assignment.title,
			participant.group,
			participant.segmentation,
			participant.status,
			String(participant.attempts),
			value(participant.mapScore),
			value(participant.mapCorrect),
			value(participant.mapMissing),
			value(participant.mapExcessive),
			value(participant.totalGoalPropositions),
			value(participant.mapBuildDurationSeconds),
			value(participant.segmentsVisited),
			value(participant.segmentTimeSeconds),
			value(participant.preTestRaw),
			value(participant.preTestTotal),
			value(participant.preTestScore),
			value(participant.preTestDurationSeconds),
			value(participant.postTestRaw),
			value(participant.postTestTotal),
			value(participant.postTestScore),
			value(participant.postTestDurationSeconds),
			value(participant.delayedPostTestRaw),
			value(participant.delayedPostTestTotal),
			value(participant.delayedPostTestScore),
			value(participant.delayedPostTestDurationSeconds),
			value(participant.gain),
			value(participant.normalizedGain),
			value(participant.delayedGain),
			participant.completeness,
			value(participant.questionnaireMean),
			value(participant.tamMean),
			value(participant.tamPuMean),
			value(participant.tamPeouMean),
		]);
	}
	return Papa.unparse(rows, { header: false });
}

export const exportAnalyticsData = Effect.fn("exportAnalyticsData")(function* (
	input: ExportAnalyticsDataInput,
) {
	const timestamp = new Date().toISOString().replace(/[:.]/g, "").substring(0, 15);

	if (input.format === "anonymous") {
		return yield* Schema.encode(ExportResultSchema)({
			filename: `KB-Anonymous-Research-${timestamp}.csv`,
			data: buildAnonymousResearchCsv(input.analytics),
			contentType: "text/csv",
		});
	}

	if (input.format === "prepost") {
		return yield* Schema.encode(ExportResultSchema)({
			filename: `KB-PrePost-Gain-${timestamp}.csv`,
			data: buildPrePostGainCsv(input.analytics),
			contentType: "text/csv",
		});
	}

	if (input.format === "csv") {
		const csvHeader = [
			"UserID",
			"UserEmail",
			"UserName",
			"StudentID",
			"AssignmentTitle",
			"StudyGroup",
			"Condition",
			"LearnerMapID",
			"Status",
			"ParticipantCompleteness",
			"Attempt",
			"Score",
			"Correct",
			"Missing",
			"Excessive",
			"TotalGoalPropositions",
			"SubmittedAt",
			"ConfigChosenAt",
			"MapBuildDurationSeconds",
			"PreTestRaw",
			"PreTestTotal",
			"PreTestScore",
			"PreTestDurationSeconds",
			"PostTestRaw",
			"PostTestTotal",
			"PostTestScore",
			"PostTestDurationSeconds",
			"DelayedPostTestRaw",
			"DelayedPostTestTotal",
			"DelayedPostTestScore",
			"DelayedPostTestDurationSeconds",
			"QuestionnaireMean",
			"QuestionnaireLikertCount",
			"TAMMean",
			"TAMPuMean",
			"TAMPeouMean",
			"SegmentConfigID",
			"SegmentConfigName",
			"ConfigSelection",
			"SegmentsVisited",
			"SegmentTimeSeconds",
		];
		const csvData = [csvHeader];

		// One row per attempt: study group, condition, configuration, map
		// diagnosis, and form results travel together so the file can be
		// analyzed directly in Excel/R/SPSS, even without a map.
		const analytics: AssignmentAnalytics = input.analytics;
		for (const { learner, map, status, completeness, pre, post, delayed } of analyticsRows(
			analytics,
		)) {
			csvData.push([
				value(learner.userId),
				value(learner.userEmail),
				value(learner.userName),
				value(learner.studentId),
				value(analytics.assignment.title),
				value(learner.studyGroup),
				learner.condition ?? conditionForStudyGroup(learner.studyGroup),
				value(map?.learnerMapId),
				status,
				completeness,
				value(map?.attempt),
				status === "draft" ? "" : value(map?.score),
				value(map?.correct),
				value(map?.missing),
				value(map?.excessive),
				value(map?.totalGoalPropositions),
				map?.submittedAt ? new Date(map.submittedAt).toISOString() : "",
				map?.configChosenAt ? new Date(map.configChosenAt).toISOString() : "",
				value(map?.mapBuildDurationSeconds),
				value(pre.preTestRaw),
				value(pre.preTestTotal),
				value(pre.preTestScore),
				value(pre.preTestDurationSeconds),
				value(post.postTestRaw),
				value(post.postTestTotal),
				value(post.postTestScore),
				value(post.postTestDurationSeconds),
				value(delayed.delayedPostTestRaw),
				value(delayed.delayedPostTestTotal),
				value(delayed.delayedPostTestScore),
				value(delayed.delayedPostTestDurationSeconds),
				value(learner.questionnaireMean),
				value(learner.questionnaireLikertCount),
				value(learner.tamMean),
				value(learner.tamPuMean),
				value(learner.tamPeouMean),
				value((map ?? learner).segmentConfigId),
				map ? configurationLabel(map) : value(learner.segmentConfigName),
				value(map?.configSelection),
				value(map?.segmentsVisited),
				value(map?.segmentTimeSeconds),
			]);
		}

		const csv = Papa.unparse(csvData, { header: false });

		return yield* Schema.encode(ExportResultSchema)({
			filename: `KB-Analytics-${timestamp}.csv`,
			data: csv,
			contentType: "text/csv",
		});
	}

	const jsonData = {
		assignment: input.analytics.assignment,
		goalMap: input.analytics.goalMap,
		learners: input.analytics.learners,
		notStartedLearners: input.analytics.notStartedLearners ?? [],
		summary: input.analytics.summary,
		exportedAt: new Date().toISOString(),
	};

	return yield* Schema.encode(ExportResultSchema)({
		filename: `KB-Analytics-${timestamp}.json`,
		// @effect-diagnostics-next-line preferSchemaOverJson:off
		data: JSON.stringify(jsonData, null, 2),
		contentType: "application/json",
	});
});
