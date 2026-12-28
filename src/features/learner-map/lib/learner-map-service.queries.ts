import { and, asc, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { Effect, Schema } from "effect";

import { PerLinkDiagnosisSchema } from "@/features/analyzer/lib/analytics-service.shared";
import { withEffectiveNodeIds } from "@/features/goal-map/lib/segment-tree";
import { liveGroupConfigForStudyGroup } from "@/lib/study-group-config";
import { parseJson, roundToDecimals, safeParseJson } from "@/lib/utils";
import { Database } from "@/server/db/client";
import {
	assignments,
	assignmentTargets,
	diagnoses,
	formProgress,
	forms,
	goalMaps,
	kits,
	learnerMaps,
	mapSegments,
	segmentConfigs,
	studyParticipants,
	texts,
} from "@/server/db/schema/app-schema";
import { cohortMembers, user } from "@/server/db/schema/auth-schema";

import { EdgeSchema, NodeSchema } from "./comparator";
import {
	effectiveSegmentationOffer,
	type ConfigSelection,
	GetAssignmentForStudentInput,
	GetDiagnosisInput,
	GetPeerStatsInput,
	GoalMapNotFoundError,
	mapStudyGroupToCondition,
	readCompletedTreatmentCounts,
	readCompletedTreatmentScores,
	requireAssignmentMembership,
	resolveLearnerSegmentation,
} from "./learner-map-service.shared";

export const listStudentAssignments = Effect.fn("listStudentAssignments")(function* (
	userId: string,
) {
	const db = yield* Database;

	const userCohorts = yield* db
		.select({ cohortId: cohortMembers.cohortId })
		.from(cohortMembers)
		.where(and(eq(cohortMembers.userId, userId), isNull(cohortMembers.deletedAt)));

	const cohortIds = userCohorts.map((c) => c.cohortId);

	const assignmentsData = yield* db
		.select({
			id: assignments.id,
			title: assignments.title,
			description: assignments.description,
			goalMapId: assignments.goalMapId,
			kitId: assignments.kitId,
			dueAt: assignments.dueAt,
			preTestFormId: assignments.preTestFormId,
			postTestFormId: assignments.postTestFormId,
			delayedPostTestFormId: assignments.delayedPostTestFormId,
			questionnaireFormId: assignments.questionnaireFormId,
			tamFormId: assignments.tamFormId,
			groupConfigIds: assignments.groupConfigIds,
			participantGroup: studyParticipants.studyGroup,
			createdAt: assignments.createdAt,
			goalMapTitle: sql<string | null>`goal_maps.title`.as("goal_map_title"),
		})
		.from(assignments)
		.innerJoin(
			assignmentTargets,
			and(
				eq(assignmentTargets.assignmentId, assignments.id),
				isNull(assignmentTargets.deletedAt),
				or(
					eq(assignmentTargets.userId, userId),
					cohortIds.length > 0
						? inArray(assignmentTargets.cohortId, cohortIds)
						: eq(assignmentTargets.userId, ""),
				),
			),
		)
		.leftJoin(goalMaps, and(eq(assignments.goalMapId, goalMaps.id), isNull(goalMaps.deletedAt)))
		.leftJoin(
			studyParticipants,
			and(
				eq(studyParticipants.assignmentId, assignments.id),
				eq(studyParticipants.userId, userId),
			),
		)
		.where(and(isNull(assignments.deletedAt)))
		.orderBy(desc(assignments.createdAt));

	// A student can now have several attempts; the assignment list shows the
	// latest attempt's state (draft while working, submitted after handing in).
	const assignmentIdsForLearner = Array.from(new Set(assignmentsData.map((a) => a.id)));
	const learnerMapRows =
		assignmentIdsForLearner.length > 0
			? yield* db
					.select({
						assignmentId: learnerMaps.assignmentId,
						status: learnerMaps.status,
						attempt: learnerMaps.attempt,
						updatedAt: learnerMaps.updatedAt,
					})
					.from(learnerMaps)
					.where(
						and(
							inArray(learnerMaps.assignmentId, assignmentIdsForLearner),
							eq(learnerMaps.userId, userId),
							isNull(learnerMaps.deletedAt),
						),
					)
					.orderBy(asc(learnerMaps.attempt))
			: [];
	const latestLearnerMapByAssignment = new Map<
		string,
		{ status: "draft" | "submitted" | "graded"; attempt: number; updatedAt: Date }
	>();
	for (const row of learnerMapRows) {
		latestLearnerMapByAssignment.set(row.assignmentId, {
			status: row.status,
			attempt: row.attempt,
			updatedAt: row.updatedAt,
		});
	}

	const formIds = assignmentsData.flatMap((a) =>
		[a.preTestFormId, a.postTestFormId, a.questionnaireFormId, a.tamFormId].filter(
			(id): id is string => id !== null,
		),
	);

	const progressRows: Array<typeof formProgress.$inferSelect> =
		formIds.length > 0
			? yield* db
					.select()
					.from(formProgress)
					.where(
						and(
							inArray(formProgress.formId, formIds),
							eq(formProgress.userId, userId),
							isNull(formProgress.deletedAt),
						),
					)
			: [];

	const progressByFormId = new Map(progressRows.map((p) => [p.formId, p]));

	// A questionnaire or TAM form that is still a draft (not yet published)
	// must not appear in the student flow: the teacher may still be editing it.
	const scheduleFormIds = Array.from(
		new Set(
			assignmentsData
				.flatMap((a) => [a.questionnaireFormId, a.tamFormId])
				.filter((id): id is string => id !== null),
		),
	);
	const publishedScheduleFormIds = new Set<string>();
	if (scheduleFormIds.length > 0) {
		const scheduleRows = yield* db
			.select({ id: forms.id, status: forms.status })
			.from(forms)
			.where(and(inArray(forms.id, scheduleFormIds), isNull(forms.deletedAt)));
		for (const row of scheduleRows) {
			if (row.status === "published") {
				publishedScheduleFormIds.add(row.id);
			}
		}
	}

	const userRows = yield* db
		.select({ studyGroup: user.studyGroup })
		.from(user)
		.where(and(eq(user.id, userId), isNull(user.deletedAt)))
		.limit(1);
	const assignmentGoalMapIds = Array.from(new Set(assignmentsData.map((row) => row.goalMapId)));
	const liveConfigRows =
		assignmentGoalMapIds.length > 0
			? yield* db
					.select({ id: segmentConfigs.id, goalMapId: segmentConfigs.goalMapId })
					.from(segmentConfigs)
					.where(
						and(
							inArray(segmentConfigs.goalMapId, assignmentGoalMapIds),
							isNull(segmentConfigs.deletedAt),
						),
					)
			: [];
	const liveConfigIdsByGoalMap = new Map<string, string[]>();
	for (const config of liveConfigRows) {
		const ids = liveConfigIdsByGoalMap.get(config.goalMapId) ?? [];
		ids.push(config.id);
		liveConfigIdsByGoalMap.set(config.goalMapId, ids);
	}

	const uniqueAssignments = new Map(
		assignmentsData.map((row) => {
			const studyGroup = row.participantGroup ?? userRows[0]?.studyGroup ?? null;
			const latestLearnerMap = latestLearnerMapByAssignment.get(row.id);
			const isGroupMapped = Boolean(row.groupConfigIds);
			const mappedConfigId = liveGroupConfigForStudyGroup(
				row.groupConfigIds,
				studyGroup,
				liveConfigIdsByGoalMap.get(row.goalMapId) ?? [],
			);
			return [
				row.id,
				{
					studyGroup,
					condition: isGroupMapped
						? mappedConfigId
							? ("concept_map" as const)
							: null
						: mapStudyGroupToCondition(studyGroup, row.groupConfigIds),
					id: row.id,
					title: row.title,
					description: row.description,
					goalMapId: row.goalMapId,
					kitId: row.kitId,
					preTestFormId: row.preTestFormId,
					postTestFormId: row.postTestFormId,
					delayedPostTestFormId: row.delayedPostTestFormId,
					questionnaireFormId:
						row.questionnaireFormId &&
						publishedScheduleFormIds.has(row.questionnaireFormId)
							? row.questionnaireFormId
							: null,
					tamFormId:
						row.tamFormId && publishedScheduleFormIds.has(row.tamFormId)
							? row.tamFormId
							: null,
					goalMapTitle: row.goalMapTitle,
					dueAt: row.dueAt?.getTime(),
					createdAt: row.createdAt?.getTime(),
					status: latestLearnerMap?.status || "not_started",
					attempt: latestLearnerMap?.attempt || 0,
					isLate:
						row.dueAt &&
						row.dueAt.getTime() < Date.now() &&
						latestLearnerMap?.status !== "submitted",
					lastUpdated: latestLearnerMap?.updatedAt?.getTime(),
					preTestCompleted:
						!row.preTestFormId ||
						progressByFormId.get(row.preTestFormId)?.status === "completed",
					postTestCompleted:
						!row.postTestFormId ||
						progressByFormId.get(row.postTestFormId)?.status === "completed",
					questionnaireCompleted:
						!row.questionnaireFormId ||
						publishedScheduleFormIds.has(row.questionnaireFormId) === false ||
						progressByFormId.get(row.questionnaireFormId)?.status === "completed",
					tamCompleted:
						!row.tamFormId ||
						publishedScheduleFormIds.has(row.tamFormId) === false ||
						progressByFormId.get(row.tamFormId)?.status === "completed",
				},
			];
		}),
	);

	return Array.from(uniqueAssignments.values());
});

export const getAssignmentForStudent = Effect.fn("getAssignmentForStudent")(function* (
	userId: string,
	input: GetAssignmentForStudentInput,
) {
	const db = yield* Database;

	const { studyGroup, participant } = yield* requireAssignmentMembership(
		userId,
		input.assignmentId,
	);

	const results = yield* db
		.select({
			assignment: {
				id: assignments.id,
				title: assignments.title,
				description: assignments.description,
				readingMaterial: assignments.readingMaterial,
				timeLimitMinutes: assignments.timeLimitMinutes,
				goalMapId: assignments.goalMapId,
				kitId: assignments.kitId,
				dueAt: assignments.dueAt,
				preTestFormId: assignments.preTestFormId,
				postTestFormId: assignments.postTestFormId,
				delayedPostTestFormId: assignments.delayedPostTestFormId,
				tamFormId: assignments.tamFormId,
				delayedPostTestDelayDays: assignments.delayedPostTestDelayDays,
				allowedConfigIds: assignments.allowedConfigIds,
				configPolicy: assignments.configPolicy,
				allowFullMap: assignments.allowFullMap,
				groupConfigIds: assignments.groupConfigIds,
			},
			kit: {
				// Alias joined columns: unaliased, kits.id / learner_maps.id both
				// produce a result column named "id" which overwrites assignments.id
				// when the driver keys rows by column name. With no learner map row
				// (a first attempt) the overwritten values are null, drizzle maps
				// the whole nested kit object to null, and the student's canvas
				// gets stuck on "Loading assignment…".
				id: sql<string>`kits.id`.as("kit_row_id"),
				nodes: kits.nodes,
				edges: kits.edges,
				textId: kits.textId,
			},
			goalMap: {
				textId: sql<string | null>`goal_maps.text_id`.as("goal_map_text_id"),
			},
		})
		.from(assignments)
		.leftJoin(kits, and(eq(kits.id, assignments.kitId), isNull(kits.deletedAt)))
		.leftJoin(goalMaps, and(eq(goalMaps.id, assignments.goalMapId), isNull(goalMaps.deletedAt)))
		.where(and(eq(assignments.id, input.assignmentId), isNull(assignments.deletedAt)))
		.limit(1);

	const result = results[0];
	if (!result || !result.kit) return null;

	// Every attempt is its own row, so fetch the newest attempt explicitly;
	// joining learner_maps here would return the oldest row first.
	const learnerMapRows = yield* db
		.select({
			id: learnerMaps.id,
			nodes: learnerMaps.nodes,
			edges: learnerMaps.edges,
			status: learnerMaps.status,
			attempt: learnerMaps.attempt,
			controlText: learnerMaps.controlText,
			segmentConfigId: learnerMaps.segmentConfigId,
			configSelection: learnerMaps.configSelection,
			completedTreatmentCounts: learnerMaps.completedTreatmentCounts,
			completedTreatmentScores: learnerMaps.completedTreatmentScores,
		})
		.from(learnerMaps)
		.where(
			and(
				eq(learnerMaps.assignmentId, input.assignmentId),
				eq(learnerMaps.userId, userId),
				isNull(learnerMaps.deletedAt),
			),
		)
		.orderBy(desc(learnerMaps.attempt))
		.limit(1);
	const learnerMap = learnerMapRows[0] ?? null;

	const textId = result.kit.textId || result.goalMap?.textId;
	const [kitNodes, kitEdges, learnerMapNodes, learnerMapEdges, materialText, segments] =
		yield* Effect.all(
			[
				safeParseJson(result.kit.nodes, [], Schema.Array(NodeSchema)),
				safeParseJson(result.kit.edges, [], Schema.Array(EdgeSchema)),
				learnerMap
					? safeParseJson(learnerMap.nodes, [], Schema.Array(NodeSchema))
					: Effect.succeed([]),
				learnerMap
					? safeParseJson(learnerMap.edges, [], Schema.Array(EdgeSchema))
					: Effect.succeed([]),
				textId
					? Effect.promise(() =>
							db
								.select({ content: texts.content })
								.from(texts)
								.where(and(eq(texts.id, textId), isNull(texts.deletedAt)))
								.limit(1)
								.then((rows) => rows[0]?.content ?? null),
						)
					: Effect.succeed(null),
				Effect.promise(() =>
					db
						.select({
							id: mapSegments.id,
							parentId: mapSegments.parentId,
							name: mapSegments.name,
							orderIndex: mapSegments.orderIndex,
							color: mapSegments.color,
							nodeIds: mapSegments.nodeIds,
							configId: mapSegments.configId,
						})
						.from(mapSegments)
						.where(
							and(
								eq(mapSegments.goalMapId, result.assignment.goalMapId),
								isNull(mapSegments.deletedAt),
							),
						)
						.orderBy(asc(mapSegments.orderIndex))
						.then((rows) =>
							withEffectiveNodeIds(
								rows.map((row) => ({
									id: row.id,
									parentId: row.parentId,
									name: row.name,
									orderIndex: row.orderIndex,
									color: row.color,
									nodeIds: Array.isArray(row.nodeIds) ? row.nodeIds : [],
									configId: row.configId,
								})),
							),
						),
				),
			],
			{ concurrency: 10 },
		);

	// Which designs this assignment offers, and the treatment this attempt is
	// already working through. Segments reach the learner only for the resolved
	// configuration; Full gets none, so the editor shows the whole map.
	type LearnerSegmentRow = {
		id: string;
		parentId: string | null;
		name: string;
		orderIndex: number;
		color: string | null;
		nodeIds: string[];
		configId: string | null;
	};
	const segmentRows = segments as LearnerSegmentRow[];
	const mapConfigRows = yield* db
		.select({ id: segmentConfigs.id, name: segmentConfigs.name })
		.from(segmentConfigs)
		.where(
			and(
				eq(segmentConfigs.goalMapId, result.assignment.goalMapId),
				isNull(segmentConfigs.deletedAt),
			),
		)
		.orderBy(asc(segmentConfigs.orderIndex), asc(segmentConfigs.createdAt));
	const storedAllowedConfigIds = Array.isArray(result.assignment.allowedConfigIds)
		? result.assignment.allowedConfigIds.filter((id): id is string => typeof id === "string")
		: [];
	const liveConfigIds = mapConfigRows.map((row) => row.id);
	const isGroupMapped = Boolean(result.assignment.groupConfigIds);
	const mappedConfigId = liveGroupConfigForStudyGroup(
		result.assignment.groupConfigIds,
		studyGroup,
		liveConfigIds,
	);
	const offer = isGroupMapped
		? {
				allowedConfigIds: mappedConfigId ? [mappedConfigId] : [],
				configPolicy: "pinned" as const,
				allowFullMap: false,
			}
		: effectiveSegmentationOffer(
				{
					allowedConfigIds: storedAllowedConfigIds,
					configPolicy: result.assignment.configPolicy,
					allowFullMap: result.assignment.allowFullMap,
				},
				liveConfigIds,
			);
	const offeredConfigs = offer.allowedConfigIds.flatMap((id) => {
		const config = mapConfigRows.find((row) => row.id === id);
		if (!config) return [];
		return [
			{
				id: config.id,
				name: config.name,
				segmentCount: segmentRows.filter((segment) => segment.configId === id).length,
			},
		];
	});

	const preTestRequired = isGroupMapped
		? !participant
		: result.assignment.preTestFormId
			? yield* Effect.promise(() =>
					db
						.select({ status: formProgress.status })
						.from(formProgress)
						.where(
							and(
								eq(formProgress.formId, result.assignment.preTestFormId as string),
								eq(formProgress.userId, userId),
								isNull(formProgress.deletedAt),
							),
						)
						.limit(1)
						.then((rows) => rows[0]?.status !== "completed"),
				)
			: false;

	const segmentation = resolveLearnerSegmentation({
		offer,
		offeredConfigIds: offeredConfigs.map((config) => config.id),
		stored: {
			selection: (learnerMap?.configSelection as ConfigSelection | null) ?? null,
			configId: learnerMap?.segmentConfigId ?? null,
		},
		preTestRequired,
		groupConfigId: mappedConfigId,
	});
	const learnerSegments =
		segmentation.status === "ready" && segmentation.configId
			? segmentRows.filter((segment) => segment.configId === segmentation.configId)
			: [];

	return {
		studyGroup,
		condition: isGroupMapped
			? mappedConfigId
				? ("concept_map" as const)
				: null
			: mapStudyGroupToCondition(studyGroup, result.assignment.groupConfigIds),
		assignment: {
			...result.assignment,
			dueAt: result.assignment.dueAt?.getTime(),
		},
		kit: {
			id: result.kit.id,
			nodes: kitNodes,
			edges: kitEdges,
		},
		materialText: result.assignment.readingMaterial || materialText || null,
		segments: learnerSegments,
		segmentation: {
			status: segmentation.status,
			selection: segmentation.selection,
			configId: segmentation.configId,
			preTestRequired,
			allowFullMap: offer.allowFullMap,
			options: offeredConfigs,
			attemptCounts: readCompletedTreatmentCounts(learnerMap?.completedTreatmentCounts),
			attemptScores: readCompletedTreatmentScores(learnerMap?.completedTreatmentScores),
		},
		learnerMap: learnerMap
			? {
					id: learnerMap.id,
					// Choosing a treatment creates the attempt before anything is
					// saved, so the canvas starts from the kit until the learner
					// has their own draft.
					nodes: learnerMap.nodes === null ? kitNodes : learnerMapNodes,
					edges: learnerMap.edges === null ? kitEdges : learnerMapEdges,
					status: learnerMap.status,
					attempt: learnerMap.attempt,
					controlText: learnerMap.controlText,
				}
			: null,
	};
});

export const getDiagnosis = Effect.fn("getDiagnosis")(function* (
	userId: string,
	input: GetDiagnosisInput,
) {
	const db = yield* Database;

	const results = yield* db
		.select({
			learnerMap: {
				id: learnerMaps.id,
				userId: learnerMaps.userId,
				nodes: learnerMaps.nodes,
				edges: learnerMaps.edges,
				status: learnerMaps.status,
				attempt: learnerMaps.attempt,
				submittedAt: learnerMaps.submittedAt,
				goalMapId: learnerMaps.goalMapId,
			},
			assignment: {
				goalMapId: assignments.goalMapId,
				title: assignments.title,
				postTestFormId: assignments.postTestFormId,
			},
			diagnosis: {
				// Alias: diagnoses.id would otherwise overwrite learnerMaps.id
				// (both map to a result column named "id").
				id: sql<string>`diagnoses.id`.as("diagnosis_id"),
				summary: diagnoses.summary,
				score: diagnoses.score,
				perLink: diagnoses.perLink,
				createdAt: diagnoses.createdAt,
			},
		})
		.from(learnerMaps)
		.innerJoin(
			assignments,
			and(eq(assignments.id, learnerMaps.assignmentId), isNull(assignments.deletedAt)),
		)
		.leftJoin(diagnoses, eq(diagnoses.learnerMapId, learnerMaps.id))
		.where(
			and(
				eq(learnerMaps.assignmentId, input.assignmentId),
				eq(learnerMaps.userId, userId),
				inArray(learnerMaps.status, ["submitted", "graded"]),
				isNull(learnerMaps.deletedAt),
			),
		)
		.orderBy(desc(learnerMaps.attempt), desc(diagnoses.createdAt))
		.limit(1);

	const result = results[0];
	if (!result) {
		return null;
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
		.where(and(eq(goalMaps.id, result.assignment.goalMapId), isNull(goalMaps.deletedAt)))
		.limit(1);

	const goalMap = goalMapRows[0];
	if (!goalMap) {
		return yield* new GoalMapNotFoundError({ goalMapId: result.assignment.goalMapId });
	}

	const diagnosisData = result.diagnosis?.perLink
		? yield* parseJson(result.diagnosis.perLink, PerLinkDiagnosisSchema)
		: null;

	const [learnerMapNodes, learnerMapEdges, goalMapNodes, goalMapEdges] = yield* Effect.all(
		[
			safeParseJson(result.learnerMap.nodes, [], Schema.Array(NodeSchema)),
			safeParseJson(result.learnerMap.edges, [], Schema.Array(EdgeSchema)),
			safeParseJson(goalMap.nodes, [], Schema.Array(NodeSchema)),
			safeParseJson(goalMap.edges, [], Schema.Array(EdgeSchema)),
		],
		{ concurrency: 10 },
	);

	return {
		learnerMap: {
			id: result.learnerMap.id,
			userId: result.learnerMap.userId,
			nodes: learnerMapNodes,
			edges: learnerMapEdges,
			status: result.learnerMap.status,
			attempt: result.learnerMap.attempt,
			submittedAt: result.learnerMap.submittedAt?.getTime() ?? null,
		},
		goalMap: {
			id: goalMap.id,
			title: goalMap.title,
			nodes: goalMapNodes,
			edges: goalMapEdges,
			direction: goalMap.direction,
		},
		assignment: {
			title: result.assignment.title,
			postTestFormId: result.assignment.postTestFormId,
		},
		diagnosis: result.diagnosis
			? {
					id: result.diagnosis.id,
					summary: result.diagnosis.summary,
					score: result.diagnosis.score,
					correct: diagnosisData?.correct ?? [],
					missing: diagnosisData?.missing ?? [],
					excessive: diagnosisData?.excessive ?? [],
				}
			: null,
	};
});

export const getPeerStats = Effect.fn("getPeerStats")(function* (
	userId: string,
	input: GetPeerStatsInput,
) {
	const db = yield* Database;

	const allSubmittedMaps = yield* db
		.select({
			id: learnerMaps.id,
			userId: learnerMaps.userId,
			score: diagnoses.score,
			attempt: learnerMaps.attempt,
		})
		.from(learnerMaps)
		.leftJoin(diagnoses, eq(diagnoses.learnerMapId, learnerMaps.id))
		.where(
			and(
				eq(learnerMaps.assignmentId, input.assignmentId),
				eq(learnerMaps.status, "submitted"),
				isNull(learnerMaps.deletedAt),
			),
		)
		.orderBy(asc(learnerMaps.attempt), asc(diagnoses.createdAt));

	// A student can submit several treatments/attempts now. Peer stats
	// compare each student's latest submitted attempt so one student's
	// extra tries do not count as extra peers.
	const latestByUser = new Map<
		string,
		{ userId: string; score: number | null; attempt: number }
	>();
	for (const row of allSubmittedMaps) {
		const current = latestByUser.get(row.userId);
		if (
			!current ||
			row.attempt > current.attempt ||
			(row.attempt === current.attempt && row.score !== null)
		) {
			latestByUser.set(row.userId, {
				userId: row.userId,
				score: row.score,
				attempt: row.attempt,
			});
		}
	}
	const latestSubmittedMaps = Array.from(latestByUser.values());

	const currentUserMaps = allSubmittedMaps.filter((m) => m.userId === userId);
	const peerMaps = latestSubmittedMaps.filter((m) => m.userId !== userId);

	const peerScores = peerMaps
		.map((m) => m.score)
		.filter((s): s is number => s !== null && s !== undefined);

	if (peerScores.length === 0) {
		return {
			count: 0,
			avgScore: null,
			medianScore: null,
			highestScore: null,
			lowestScore: null,
			userPercentile: null,
		};
	}

	const sortedScores = peerScores.slice().sort((a, b) => a - b);
	const avgScore = sortedScores.reduce((a, b) => a + b, 0) / sortedScores.length;
	const medianScore = sortedScores[Math.floor(sortedScores.length / 2)];
	const highestScore = sortedScores[sortedScores.length - 1];
	const lowestScore = sortedScores[0];

	const userBestScore = Math.max(...currentUserMaps.map((m) => m.score ?? 0));
	const userPercentile =
		(peerScores.filter((s) => s < userBestScore).length / peerScores.length) * 100;

	return {
		count: peerScores.length,
		avgScore: roundToDecimals(avgScore, 2),
		medianScore: roundToDecimals(medianScore, 2),
		highestScore: roundToDecimals(highestScore, 2),
		lowestScore: roundToDecimals(lowestScore, 2),
		userPercentile: roundToDecimals(userPercentile, 1),
	};
});
