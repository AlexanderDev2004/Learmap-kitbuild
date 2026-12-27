import { and, asc, avg, count, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { Effect, Schema } from "effect";

import { isCorrectMcqAnswer } from "@/features/form/lib/form-scoring";
import { QuestionOptions, uniqueFormAssignments } from "@/features/form/lib/form-service.shared";
import {
	classifyEdges,
	compareMaps,
	EdgeSchema,
	NodeSchema,
} from "@/features/learner-map/lib/comparator";
import { safeParseJson } from "@/lib/utils";
import { Database } from "@/server/db/client";
import {
	assignments,
	assignmentTargets,
	diagnoses,
	formResponses,
	forms,
	goalMaps,
	kits,
	learnerMaps,
	mapSegments,
	questions,
	segmentActivity,
	segmentConfigs,
	studyParticipants,
} from "@/server/db/schema/app-schema";
import { cohortMembers, user } from "@/server/db/schema/auth-schema";

import {
	AssignmentNotFoundError,
	conditionForStudyGroup,
	GetAnalyticsForAssignmentInput,
	GetLearnerMapForAnalyticsInput,
	GetLearnerSummaryTextInput,
	GetMultipleLearnerMapsInput,
	GoalMapDirectionSchema,
	GoalMapNotFoundError,
	LearnerAnalyticsSchema,
	LearnerMapNotFoundError,
	LearnerSummaryTextSchema,
	latestDiagnosisByLearnerMap,
	PerLinkDiagnosisSchema,
	scoreToPercent,
	summarizeLikertAnswers,
} from "./analytics-service.shared";

export type LearnerMapResult = Awaited<
	Effect.Effect.Success<ReturnType<typeof getLearnerMapForAnalytics>>
>;

export const getTeacherAssignments = Effect.fn("getTeacherAssignments")(function* (
	userId: string,
	opts: { isAdmin?: boolean } = {},
) {
	const db = yield* Database;

	const assignmentsWithStats = yield* db
		.select({
			id: assignments.id,
			title: assignments.title,
			goalMapId: assignments.goalMapId,
			goalMapTitle: goalMaps.title,
			// Alias: an unaliased kits.id would collide with assignments.id on
			// the "id" result column and overwrite it (see goal-map-service.queries).
			kitId: sql<string | null>`kits.id`.as("kit_id"),
			createdAt: assignments.createdAt,
			dueAt: assignments.dueAt,
			submissionCount: count(learnerMaps.id),
			avgScore: avg(diagnoses.score),
		})
		.from(assignments)
		.leftJoin(goalMaps, and(eq(assignments.goalMapId, goalMaps.id), isNull(goalMaps.deletedAt)))
		.leftJoin(kits, and(eq(assignments.kitId, kits.id), isNull(kits.deletedAt)))
		.leftJoin(
			learnerMaps,
			and(
				eq(learnerMaps.assignmentId, assignments.id),
				isNull(learnerMaps.deletedAt),
				inArray(learnerMaps.status, ["submitted", "graded"]),
			),
		)
		.leftJoin(diagnoses, eq(diagnoses.learnerMapId, learnerMaps.id))
		.where(
			and(
				// Admins oversee every class, so they get all assignments; teachers
				// only see the ones they created themselves.
				...(opts.isAdmin ? [] : [eq(assignments.createdBy, userId)]),
				isNull(assignments.deletedAt),
			),
		)
		.groupBy(assignments.id, goalMaps.title, kits.id, assignments.createdAt, assignments.dueAt)
		.orderBy(desc(assignments.createdAt));

	return assignmentsWithStats.map((row) => ({
		id: row.id,
		title: row.title,
		goalMapId: row.goalMapId,
		goalMapTitle: row.goalMapTitle,
		kitId: row.kitId,
		totalSubmissions: Number(row.submissionCount ?? 0),
		avgScore: row.avgScore ? Number(row.avgScore) : null,
		createdAt: row.createdAt?.getTime() ?? 0,
		dueAt: row.dueAt?.getTime() ?? null,
	}));
});

export const getAnalyticsForAssignment = Effect.fn("getAnalyticsForAssignment")(function* (
	userId: string,
	input: GetAnalyticsForAssignmentInput,
	opts: { isAdmin?: boolean } = {},
) {
	const db = yield* Database;

	const assignmentRows = yield* db
		.select({
			id: assignments.id,
			title: assignments.title,
			goalMapId: assignments.goalMapId,
			kitId: assignments.kitId,
			preTestFormId: assignments.preTestFormId,
			postTestFormId: assignments.postTestFormId,
			delayedPostTestFormId: assignments.delayedPostTestFormId,
			questionnaireFormId: assignments.questionnaireFormId,
			tamFormId: assignments.tamFormId,
			groupConfigIds: assignments.groupConfigIds,
			createdAt: assignments.createdAt,
			dueAt: assignments.dueAt,
		})
		.from(assignments)
		.where(
			and(
				// Keep in sync with getTeacherAssignments: admins can inspect any
				// assignment, teachers only their own.
				...(opts.isAdmin ? [] : [eq(assignments.createdBy, userId)]),
				eq(assignments.id, input.assignmentId),
				isNull(assignments.deletedAt),
			),
		)
		.limit(1);

	const assignment = assignmentRows[0];
	if (!assignment) {
		return yield* new AssignmentNotFoundError({
			assignmentId: input.assignmentId,
		});
	}

	const goalMapRows = yield* db
		.select({
			id: goalMaps.id,
			title: goalMaps.title,
			nodes: goalMaps.nodes,
			edges: goalMaps.edges,
			direction: goalMaps.direction,
		})
		.from(goalMaps)
		.where(and(eq(goalMaps.id, assignment.goalMapId), isNull(goalMaps.deletedAt)))
		.limit(1);

	const goalMap = goalMapRows[0];
	if (!goalMap) {
		return yield* new GoalMapNotFoundError({
			goalMapId: assignment.goalMapId,
		});
	}

	const [parsedGoalMapNodes, parsedGoalMapEdges] = yield* Effect.all(
		[
			safeParseJson(goalMap.nodes, [], Schema.Array(NodeSchema)),
			safeParseJson(goalMap.edges, [], Schema.Array(EdgeSchema)),
		],
		{ concurrency: 10 },
	);

	const learnerMapsData = yield* db
		.select({
			id: learnerMaps.id,
			userId: learnerMaps.userId,
			status: learnerMaps.status,
			attempt: learnerMaps.attempt,
			submittedAt: learnerMaps.submittedAt,
			firstInteractionAt: learnerMaps.firstInteractionAt,
			segmentConfigId: learnerMaps.segmentConfigId,
			configSelection: learnerMaps.configSelection,
			configChosenAt: learnerMaps.configChosenAt,
			userName: user.name,
			userEmail: user.email,
			studentId: user.studentId,
			studyGroup: user.studyGroup,
		})
		.from(learnerMaps)
		.innerJoin(user, and(eq(learnerMaps.userId, user.id), isNull(user.deletedAt)))
		.where(and(eq(learnerMaps.assignmentId, input.assignmentId), isNull(learnerMaps.deletedAt)))
		.orderBy(desc(learnerMaps.attempt), desc(learnerMaps.updatedAt));

	// A learner map can have more than one diagnosis (for example after a
	// re-grade). Fetch them separately and keep the newest per map so the
	// learner is counted once in every aggregate below.
	const learnerMapIds = learnerMapsData.map((map) => map.id);
	const diagnosisRows = learnerMapIds.length
		? yield* db
				.select({
					learnerMapId: diagnoses.learnerMapId,
					score: diagnoses.score,
					perLink: diagnoses.perLink,
					createdAt: diagnoses.createdAt,
				})
				.from(diagnoses)
				.where(
					and(
						inArray(diagnoses.learnerMapId, learnerMapIds),
						isNull(diagnoses.deletedAt),
					),
				)
				.orderBy(desc(diagnoses.createdAt))
		: [];
	const diagnosisByLearnerMapId = latestDiagnosisByLearnerMap(diagnosisRows);

	// Segment usage logged by the editor: how many distinct segments each
	// learner opened and how long they stayed. This is the compliance side of
	// the segmentation comparison — a score alone cannot tell whether the
	// learner actually worked segment by segment.
	const segmentUsageRows = yield* db
		.select({
			userId: segmentActivity.userId,
			attempt: segmentActivity.attempt,
			segmentId: segmentActivity.segmentId,
			configId: mapSegments.configId,
			totalMs: segmentActivity.totalMs,
		})
		.from(segmentActivity)
		.leftJoin(mapSegments, eq(mapSegments.id, segmentActivity.segmentId))
		.where(
			and(
				eq(segmentActivity.assignmentId, input.assignmentId),
				isNull(segmentActivity.deletedAt),
			),
		);
	const segmentUsageByAttempt = new Map<string, { segments: number; totalMs: number }>();
	const segmentUsageByAttemptConfig = new Map<string, { segments: number; totalMs: number }>();
	const attemptKey = (userId: string, attempt: number) => `${userId}:${attempt}`;
	const attemptConfigKey = (userId: string, attempt: number, configId: string) =>
		`${userId}:${attempt}:${configId}`;
	for (const row of segmentUsageRows) {
		const usage = segmentUsageByAttempt.get(attemptKey(row.userId, row.attempt)) ?? {
			segments: 0,
			totalMs: 0,
		};
		usage.segments += 1;
		usage.totalMs += row.totalMs;
		segmentUsageByAttempt.set(attemptKey(row.userId, row.attempt), usage);

		if (!row.configId) continue;
		const key = attemptConfigKey(row.userId, row.attempt, row.configId);
		const configUsage = segmentUsageByAttemptConfig.get(key) ?? {
			segments: 0,
			totalMs: 0,
		};
		configUsage.segments += 1;
		configUsage.totalMs += row.totalMs;
		segmentUsageByAttemptConfig.set(key, configUsage);
	}

	const segmentConfigRows = yield* db
		.select({ id: segmentConfigs.id, name: segmentConfigs.name })
		.from(segmentConfigs)
		// Deleted configurations keep their name here: past attempts must stay
		// attributable even after a teacher retires the design.
		.where(eq(segmentConfigs.goalMapId, assignment.goalMapId));
	const segmentConfigNameById = new Map(segmentConfigRows.map((row) => [row.id, row.name]));
	const participants = yield* db
		.select()
		.from(studyParticipants)
		.where(eq(studyParticipants.assignmentId, assignment.id));
	const snapshots = new Map(participants.map((row) => [row.userId, row]));

	const linkedFormIds = [
		assignment.preTestFormId,
		assignment.postTestFormId,
		assignment.delayedPostTestFormId,
		assignment.questionnaireFormId,
		assignment.tamFormId,
	].filter((formId): formId is string => formId !== null);
	const formMetaRows = linkedFormIds.length
		? yield* db
				.select({ id: forms.id, title: forms.title, type: forms.type })
				.from(forms)
				.where(and(inArray(forms.id, linkedFormIds), isNull(forms.deletedAt)))
		: [];
	// Older datasets stored the TAM survey as a questionnaire. Detect both so
	// Sheet Analytics and exports still find the TAM constructs.
	const tamForm =
		formMetaRows.find((form) => form.id === assignment.tamFormId) ??
		formMetaRows.find((form) => form.type === "tam") ??
		formMetaRows.find((form) => form.type === "questionnaire" && /tam/i.test(form.title));
	const questionnaireForm =
		assignment.questionnaireFormId && assignment.questionnaireFormId !== tamForm?.id
			? (formMetaRows.find((form) => form.id === assignment.questionnaireFormId) ?? null)
			: (formMetaRows.find(
					(form) => form.type === "questionnaire" && form.id !== tamForm?.id,
				) ?? null);

	const scoredFormIds = Array.from(
		new Set(
			[
				assignment.preTestFormId,
				assignment.postTestFormId,
				assignment.delayedPostTestFormId,
				questionnaireForm?.id ?? null,
				tamForm?.id ?? null,
			].filter((formId): formId is string => formId !== null),
		),
	);
	const questionRows = scoredFormIds.length
		? yield* db
				.select({
					id: questions.id,
					formId: questions.formId,
					type: questions.type,
					options: questions.options,
				})
				.from(questions)
				.where(and(inArray(questions.formId, scoredFormIds), isNull(questions.deletedAt)))
				.orderBy(asc(questions.orderIndex))
		: [];
	const uniqueAssignments = yield* uniqueFormAssignments(scoredFormIds);
	const legacyFormIds = scoredFormIds.filter((id) => uniqueAssignments.get(id) === assignment.id);
	const responseRows = scoredFormIds.length
		? yield* db
				.select({
					formId: formResponses.formId,
					userId: formResponses.userId,
					answers: formResponses.answers,
					timeSpentSeconds: formResponses.timeSpentSeconds,
				})
				.from(formResponses)
				.where(
					and(
						inArray(formResponses.formId, scoredFormIds),
						or(
							eq(formResponses.assignmentId, assignment.id),
							and(
								isNull(formResponses.assignmentId),
								inArray(formResponses.formId, legacyFormIds),
							),
						),
						isNull(formResponses.deletedAt),
					),
				)
		: [];

	const questionsByForm = new Map<string, typeof questionRows>();
	for (const question of questionRows) {
		const list = questionsByForm.get(question.formId) ?? [];
		list.push(question);
		questionsByForm.set(question.formId, list);
	}
	const responsesByFormAndUser = new Map<string, (typeof responseRows)[number]>();
	for (const response of responseRows) {
		responsesByFormAndUser.set(`${response.formId}:${response.userId}`, response);
	}

	const parseResponseAnswers = (formId: string, userId: string) =>
		Effect.gen(function* () {
			const response = responsesByFormAndUser.get(`${formId}:${userId}`);
			if (!response) return null;
			const answers = yield* safeParseJson(
				response.answers,
				{},
				Schema.Record({ key: Schema.String, value: Schema.Unknown }),
			);
			return { response, answers };
		});

	const scoreTestResponse = (formId: string | null, userId: string) =>
		Effect.gen(function* () {
			if (!formId) return null;
			const parsed = yield* parseResponseAnswers(formId, userId);
			if (!parsed) return null;
			const { response, answers } = parsed;
			let correct = 0;
			let total = 0;
			for (const question of questionsByForm.get(formId) ?? []) {
				const options = yield* safeParseJson(
					question.options,
					null,
					Schema.NullOr(QuestionOptions),
				);
				const isCorrect = isCorrectMcqAnswer(
					options?.type === "mcq"
						? { type: "mcq", correctOptionIds: options.correctOptionIds }
						: null,
					answers[question.id],
				);
				if (isCorrect !== null) {
					total += 1;
					if (isCorrect) correct += 1;
				}
			}
			return {
				raw: correct,
				total,
				score: total > 0 ? (correct / total) * 100 : null,
				durationSeconds: response.timeSpentSeconds,
			};
		});

	const scoreLikertResponse = (formId: string | null, userId: string, splitConstructs: boolean) =>
		Effect.gen(function* () {
			if (!formId) return null;
			const parsed = yield* parseResponseAnswers(formId, userId);
			if (!parsed) return null;
			const likertQuestionIds = (questionsByForm.get(formId) ?? [])
				.filter((question) => question.type === "likert")
				.map((question) => question.id);
			if (likertQuestionIds.length === 0) return null;
			return summarizeLikertAnswers(likertQuestionIds, parsed.answers, {
				splitConstructs,
			});
		});

	const formResults = (studentId: string) =>
		Effect.gen(function* () {
			const [preTest, postTest, delayedPostTest, questionnaireSummary, tamSummary] =
				yield* Effect.all([
					scoreTestResponse(assignment.preTestFormId, studentId),
					scoreTestResponse(assignment.postTestFormId, studentId),
					scoreTestResponse(assignment.delayedPostTestFormId, studentId),
					scoreLikertResponse(questionnaireForm?.id ?? null, studentId, false),
					scoreLikertResponse(tamForm?.id ?? null, studentId, true),
				]);
			return {
				preTestRaw: preTest?.raw ?? null,
				preTestTotal: preTest?.total ?? null,
				preTestScore: preTest?.score ?? null,
				preTestDurationSeconds: preTest?.durationSeconds ?? null,
				postTestRaw: postTest?.raw ?? null,
				postTestTotal: postTest?.total ?? null,
				postTestScore: postTest?.score ?? null,
				postTestDurationSeconds: postTest?.durationSeconds ?? null,
				delayedPostTestRaw: delayedPostTest?.raw ?? null,
				delayedPostTestTotal: delayedPostTest?.total ?? null,
				delayedPostTestScore: delayedPostTest?.score ?? null,
				delayedPostTestDurationSeconds: delayedPostTest?.durationSeconds ?? null,
				questionnaireMean: questionnaireSummary?.mean ?? null,
				questionnaireLikertCount: questionnaireSummary?.count ?? null,
				tamMean: tamSummary?.mean ?? null,
				tamPuMean: tamSummary?.puMean ?? null,
				tamPeouMean: tamSummary?.peouMean ?? null,
			};
		});
	const finalLearners = yield* Effect.all(
		learnerMapsData.map((lm) =>
			Effect.gen(function* () {
				const snapshot = snapshots.get(lm.userId);
				const diagnosis = diagnosisByLearnerMapId.get(lm.id);
				let correct = 0;
				let missing = 0;
				let excessive = 0;
				let totalGoalPropositions = 0;

				if (diagnosis?.perLink) {
					const parsed = yield* safeParseJson(
						diagnosis.perLink,
						{},
						PerLinkDiagnosisSchema,
					);
					correct = parsed.correct?.length ?? 0;
					missing = parsed.missing?.length ?? 0;
					excessive = parsed.excessive?.length ?? 0;
					totalGoalPropositions = parsed.totalGoalPropositions ?? 0;
				}

				// Build duration: first modification until submit. Null when the
				// learner never edited (imported rows) or the condition is
				// summarizing (no map to build).
				const mapBuildDurationSeconds =
					lm.submittedAt !== null && lm.firstInteractionAt !== null
						? Math.round(
								(lm.submittedAt.getTime() - lm.firstInteractionAt.getTime()) / 1000,
							)
						: null;

				const segmentConfigId = snapshot?.segmentConfigId ?? lm.segmentConfigId;
				const segmentConfigName = segmentConfigId
					? (snapshot?.segmentConfigName ??
						segmentConfigNameById.get(segmentConfigId) ??
						null)
					: lm.configSelection === "full"
						? "Full"
						: null;
				// Activity only counts for this attempt and the design it worked
				// through; a Full attempt has no segments, and legacy attempts
				// without a recorded design keep their attempt total so they still
				// appear.
				const segmentUsage = segmentConfigId
					? segmentUsageByAttemptConfig.get(
							attemptConfigKey(lm.userId, lm.attempt, segmentConfigId),
						)
					: lm.configSelection === "full"
						? undefined
						: segmentUsageByAttempt.get(attemptKey(lm.userId, lm.attempt));

				return yield* Schema.encode(LearnerAnalyticsSchema)({
					userId: lm.userId,
					userName: lm.userName,
					userEmail: lm.userEmail,
					studentId: lm.studentId ?? null,
					learnerMapId: lm.id,
					studyGroup: snapshot?.studyGroup ?? lm.studyGroup ?? undefined,
					condition: snapshot
						? "concept_map"
						: conditionForStudyGroup(lm.studyGroup, assignment.groupConfigIds) ||
							undefined,
					status: lm.status,
					score: lm.status === "draft" ? null : scoreToPercent(diagnosis?.score ?? null),
					attempt: lm.attempt,
					submittedAt: lm.submittedAt?.getTime() ?? null,
					mapBuildDurationSeconds,
					correct,
					missing,
					excessive,
					totalGoalPropositions,
					...(yield* formResults(lm.userId)),
					segmentConfigId,
					segmentConfigName,
					configSelection: lm.configSelection,
					configChosenAt: lm.configChosenAt?.getTime() ?? null,
					segmentsVisited: segmentUsage?.segments ?? 0,
					segmentTimeSeconds: segmentUsage
						? Math.round(segmentUsage.totalMs / 1000)
						: null,
				});
			}),
		),
		{ concurrency: 10 },
	);

	// A participant may have submitted forms but never opened a map, or may
	// no longer be in the assignment's current target list.
	const targetRows = yield* db
		.select({ userId: assignmentTargets.userId, cohortId: assignmentTargets.cohortId })
		.from(assignmentTargets)
		.where(
			and(
				eq(assignmentTargets.assignmentId, input.assignmentId),
				isNull(assignmentTargets.deletedAt),
			),
		);
	const cohortIds = targetRows.flatMap((t) => (t.cohortId ? [t.cohortId] : []));
	const cohortUserIds =
		cohortIds.length > 0
			? yield* db
					.select({ userId: cohortMembers.userId })
					.from(cohortMembers)
					.where(
						and(
							inArray(cohortMembers.cohortId, cohortIds),
							isNull(cohortMembers.deletedAt),
						),
					)
			: [];
	const startedUserIds = new Set(learnerMapsData.map((lm) => lm.userId));
	const respondentIds = new Set(responseRows.map((row) => row.userId));
	const targetUserIds = Array.from(
		new Set([
			...snapshots.keys(),
			...respondentIds,
			...targetRows.flatMap((t) => (t.userId ? [t.userId] : [])),
			...cohortUserIds.map((row) => row.userId),
		]),
	);
	const notStartedIds = targetUserIds.filter((id) => !startedUserIds.has(id));
	const withoutMap =
		notStartedIds.length > 0
			? yield* db
					.select({
						userId: user.id,
						userName: user.name,
						userEmail: user.email,
						studentId: user.studentId,
						studyGroup: user.studyGroup,
					})
					.from(user)
					.where(and(inArray(user.id, notStartedIds), isNull(user.deletedAt)))
			: [];
	const notStartedLearners = yield* Effect.forEach(
		withoutMap,
		(row) =>
			Effect.gen(function* () {
				const snapshot = snapshots.get(row.userId);
				return {
					...row,
					...(yield* formResults(row.userId)),
					hasParticipation: !!snapshot || respondentIds.has(row.userId),
					studyGroup: snapshot?.studyGroup ?? row.studyGroup,
					condition: snapshot
						? ("concept_map" as const)
						: conditionForStudyGroup(row.studyGroup, assignment.groupConfigIds),
					segmentConfigId: snapshot?.segmentConfigId ?? null,
					segmentConfigName: snapshot?.segmentConfigName ?? null,
				};
			}),
		{ concurrency: 10 },
	);

	const scores: number[] = [];
	for (const l of finalLearners) {
		if (l.score !== null) scores.push(l.score);
	}

	const summary = {
		// A student can submit several attempts now; learner counts stay per
		// student while the score statistics cover every attempt row.
		totalLearners: new Set(finalLearners.map((l) => l.userId)).size,
		submittedCount: new Set(
			finalLearners.filter((l) => l.status !== "draft").map((l) => l.userId),
		).size,
		draftCount: new Set(finalLearners.filter((l) => l.status === "draft").map((l) => l.userId))
			.size,
		avgScore: scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : null,
		medianScore:
			scores.length > 0 ? scores.sort((a, b) => a - b)[Math.floor(scores.length / 2)] : null,
		highestScore: scores.length > 0 ? Math.max(...scores) : null,
		lowestScore: scores.length > 0 ? Math.min(...scores) : null,
	};

	return {
		assignment: {
			id: assignment.id,
			title: assignment.title,
			goalMapId: assignment.goalMapId,
			goalMapTitle: goalMap.title,
			kitId: assignment.kitId,
			totalSubmissions: summary.submittedCount,
			requiredTests: [
				...(assignment.preTestFormId ? ["pre_test" as const] : []),
				...(assignment.postTestFormId ? ["post_test" as const] : []),
				...(assignment.delayedPostTestFormId ? ["delayed_test" as const] : []),
			],
			createdAt: assignment.createdAt?.getTime() ?? 0,
			dueAt: assignment.dueAt?.getTime() ?? null,
		},
		goalMap: {
			id: goalMap.id,
			title: goalMap.title,
			nodes: parsedGoalMapNodes,
			edges: parsedGoalMapEdges,
			direction: yield* Schema.encode(GoalMapDirectionSchema)(goalMap.direction),
		},
		learners: finalLearners,
		notStartedLearners,
		summary,
	};
});

export const getLearnerMapForAnalytics = Effect.fn("getLearnerMapForAnalytics")(function* (
	input: GetLearnerMapForAnalyticsInput,
) {
	const db = yield* Database;

	const learnerMapRows = yield* db
		.select({
			id: learnerMaps.id,
			userId: learnerMaps.userId,
			goalMapId: learnerMaps.goalMapId,
			status: learnerMaps.status,
			attempt: learnerMaps.attempt,
			submittedAt: learnerMaps.submittedAt,
			nodes: learnerMaps.nodes,
			edges: learnerMaps.edges,
			userName: user.name,
		})
		.from(learnerMaps)
		.innerJoin(user, and(eq(learnerMaps.userId, user.id), isNull(user.deletedAt)))
		.where(and(eq(learnerMaps.id, input.learnerMapId), isNull(learnerMaps.deletedAt)))
		.limit(1);

	const learnerMap = learnerMapRows[0];
	if (!learnerMap) {
		return yield* new LearnerMapNotFoundError({
			learnerMapId: input.learnerMapId,
		});
	}

	const goalMapRows = yield* db
		.select({
			id: goalMaps.id,
			title: goalMaps.title,
			nodes: goalMaps.nodes,
			edges: goalMaps.edges,
			direction: goalMaps.direction,
		})
		.from(goalMaps)
		.where(and(eq(goalMaps.id, learnerMap.goalMapId), isNull(goalMaps.deletedAt)))
		.limit(1);

	const goalMap = goalMapRows[0];
	if (!goalMap) {
		return yield* new GoalMapNotFoundError({
			goalMapId: learnerMap.goalMapId,
		});
	}

	const [parsedGoalMapNodes, parsedGoalMapEdges, parsedLearnerMapNodes, parsedLearnerMapEdges] =
		yield* Effect.all(
			[
				safeParseJson(goalMap.nodes, [], Schema.Array(NodeSchema)),
				safeParseJson(goalMap.edges, [], Schema.Array(EdgeSchema)),
				safeParseJson(learnerMap.nodes, [], Schema.Array(NodeSchema)),
				safeParseJson(learnerMap.edges, [], Schema.Array(EdgeSchema)),
			],
			{ concurrency: 10 },
		);

	const diagnosis = compareMaps(
		parsedGoalMapNodes,
		parsedGoalMapEdges,
		parsedLearnerMapNodes,
		parsedLearnerMapEdges,
	);
	const edgeClassifications = classifyEdges(parsedGoalMapEdges, parsedLearnerMapEdges);

	return {
		learnerMap: {
			id: learnerMap.id,
			userId: learnerMap.userId,
			userName: learnerMap.userName,
			status: learnerMap.status,
			attempt: learnerMap.attempt,
			submittedAt: learnerMap.submittedAt?.getTime() ?? null,
			nodes: parsedLearnerMapNodes,
			edges: parsedLearnerMapEdges,
		},
		goalMap: {
			id: goalMap.id,
			title: goalMap.title,
			nodes: parsedGoalMapNodes,
			edges: parsedGoalMapEdges,
			direction: yield* Schema.encode(GoalMapDirectionSchema)(goalMap.direction),
		},
		diagnosis,
		edgeClassifications,
	};
});

export const getMultipleLearnerMaps = Effect.fn("getMultipleLearnerMaps")(function* (
	input: GetMultipleLearnerMapsInput,
) {
	if (input.learnerMapIds.length === 0) {
		return [];
	}

	const results = yield* Effect.all(
		input.learnerMapIds.map((id) =>
			getLearnerMapForAnalytics({ learnerMapId: id }).pipe(
				Effect.tapError((error) =>
					Effect.logError("Failed to get learner map for analytics", error).pipe(
						Effect.annotateLogs({ learnerMapId: id }),
					),
				),
				Effect.catchAll(() => Effect.succeed(null)),
			),
		),
		{ concurrency: 10 },
	);

	return results.filter((r) => r !== null);
});

export const getLearnerSummaryText = Effect.fn("getLearnerSummaryText")(function* (
	input: GetLearnerSummaryTextInput,
) {
	const db = yield* Database;

	const learnerMapRows = yield* db
		.select({
			learnerMapId: learnerMaps.id,
			learnerId: learnerMaps.userId,
			learnerName: user.name,
			status: learnerMaps.status,
			submittedAt: learnerMaps.submittedAt,
			controlText: learnerMaps.controlText,
		})
		.from(learnerMaps)
		.innerJoin(user, and(eq(learnerMaps.userId, user.id), isNull(user.deletedAt)))
		.where(and(eq(learnerMaps.id, input.learnerMapId), isNull(learnerMaps.deletedAt)))
		.limit(1);

	const learnerMap = learnerMapRows[0];
	if (!learnerMap) {
		return yield* new LearnerMapNotFoundError({
			learnerMapId: input.learnerMapId,
		});
	}

	return yield* Schema.encode(LearnerSummaryTextSchema)({
		learnerMapId: learnerMap.learnerMapId,
		learnerId: learnerMap.learnerId,
		learnerName: learnerMap.learnerName,
		status: learnerMap.status,
		submittedAt: learnerMap.submittedAt?.getTime() ?? null,
		controlText: learnerMap.controlText ?? null,
	});
});
