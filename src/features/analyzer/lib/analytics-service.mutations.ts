import { Effect, Schema } from "effect";
import Papa from "papaparse";

import {
	conditionForStudyGroup,
	ExportAnalyticsDataInput,
	ExportResultSchema,
} from "./analytics-service.shared";

export const exportAnalyticsData = Effect.fn("exportAnalyticsData")(function* (
	input: ExportAnalyticsDataInput,
) {
	const timestamp = new Date().toISOString().replace(/[:.]/g, "").substring(0, 15);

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
		// analyzed directly in Excel/R/SPSS. Targeted students who never
		// started still get one placeholder row.
		const value = (v: unknown): string => (v === null || v === undefined ? "" : String(v));
		const analytics = input.analytics as {
			assignment: { title: string };
			learners: Array<Record<string, unknown>>;
			notStartedLearners?: Array<Record<string, unknown>> | null;
		};

		for (const learner of analytics.learners) {
			csvData.push([
				value(learner.userId),
				value(learner.userEmail),
				value(learner.userName),
				value(learner.studentId),
				value(analytics.assignment.title),
				value(learner.studyGroup),
				value(learner.condition),
				value(learner.learnerMapId),
				value(learner.status),
				value(learner.attempt),
				value(learner.score),
				value(learner.correct),
				value(learner.missing),
				value(learner.excessive),
				value(learner.totalGoalPropositions),
				learner.submittedAt ? new Date(learner.submittedAt as number).toISOString() : "",
				learner.configChosenAt
					? new Date(learner.configChosenAt as number).toISOString()
					: "",
				value(learner.mapBuildDurationSeconds),
				value(learner.preTestRaw),
				value(learner.preTestTotal),
				value(learner.preTestScore),
				value(learner.preTestDurationSeconds),
				value(learner.postTestRaw),
				value(learner.postTestTotal),
				value(learner.postTestScore),
				value(learner.postTestDurationSeconds),
				value(learner.delayedPostTestRaw),
				value(learner.delayedPostTestTotal),
				value(learner.delayedPostTestScore),
				value(learner.delayedPostTestDurationSeconds),
				value(learner.questionnaireMean),
				value(learner.questionnaireLikertCount),
				value(learner.tamMean),
				value(learner.tamPuMean),
				value(learner.tamPeouMean),
				value(learner.segmentConfigId),
				value(
					learner.segmentConfigName ??
						(learner.configSelection === "full" ? "Full" : "Unrecorded (legacy)"),
				),
				value(learner.configSelection),
				value(learner.segmentsVisited),
				value(learner.segmentTimeSeconds),
			]);
		}

		for (const learner of analytics.notStartedLearners ?? []) {
			const studyGroup = value(learner.studyGroup);
			csvData.push([
				value(learner.userId),
				value(learner.userEmail),
				value(learner.userName),
				value(learner.studentId),
				value(analytics.assignment.title),
				studyGroup,
				conditionForStudyGroup(studyGroup),
				"",
				"not_started",
				...Array.from({ length: csvHeader.length - 9 }, () => ""),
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
