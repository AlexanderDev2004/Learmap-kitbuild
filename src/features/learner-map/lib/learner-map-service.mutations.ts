import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { Effect, Schema } from "effect";

import { liveGroupConfigForStudyGroup } from "@/lib/study-group-config";
import { randomString, safeParseJson } from "@/lib/utils";
import { Database } from "@/server/db/client";
import {
	assignments,
	diagnoses,
	formProgress,
	goalMaps,
	learnerMaps,
	mapSegments,
	segmentActivity,
	segmentConfigs,
} from "@/server/db/schema/app-schema";

import { compareMaps, EdgeSchema, NodeSchema } from "./comparator";
import {
	AccessDeniedError,
	AssignmentNotFoundError,
	ChooseSegmentConfigInput,
	effectiveSegmentationOffer,
	GoalMapNotFoundError,
	LearnerMapAlreadySubmittedError,
	LearnerMapNotFoundError,
	NoPreviousAttemptError,
	PreviousAttemptNotSubmittedError,
	RecordSegmentActivityInput,
	readCompletedTreatmentCounts,
	readCompletedTreatmentScores,
	recordCompletedAttempt,
	recordCompletedScore,
	requireAssignmentCondition,
	requireAssignmentMembership,
	resolveLearnerSegmentation,
	saveContentMatchesCondition,
	SegmentChoiceError,
	SegmentNotFoundError,
	SubmitLearnerMapInput,
	StartNewAttemptInput,
	SubmitControlTextInput,
} from "./learner-map-service.shared";

/** Live configurations of a goal map, in the order the editor lists them. */
const liveMapConfigIds = (goalMapId: string) =>
	Effect.gen(function* () {
		const db = yield* Database;
		const rows = yield* db
			.select({ id: segmentConfigs.id })
			.from(segmentConfigs)
			.where(and(eq(segmentConfigs.goalMapId, goalMapId), isNull(segmentConfigs.deletedAt)))
			.orderBy(asc(segmentConfigs.orderIndex), asc(segmentConfigs.createdAt));
		return rows.map((row) => row.id);
	});

export const saveLearnerMap = Effect.fn("saveLearnerMap")(function* (
	userId: string,
	data: {
		assignmentId: string;
		nodes?: string | null;
		edges?: string | null;
		controlText?: string | null;
	},
) {
	const db = yield* Database;

	const assignmentRows = yield* db
		.select({
			id: assignments.id,
			goalMapId: assignments.goalMapId,
			kitId: assignments.kitId,
			allowedConfigIds: assignments.allowedConfigIds,
			configPolicy: assignments.configPolicy,
			allowFullMap: assignments.allowFullMap,
			groupConfigIds: assignments.groupConfigIds,
		})
		.from(assignments)
		.where(and(eq(assignments.id, data.assignmentId), isNull(assignments.deletedAt)))
		.limit(1);

	const assignment = assignmentRows[0];
	if (!assignment) {
		return yield* new AssignmentNotFoundError({ assignmentId: data.assignmentId });
	}

	const membership = yield* requireAssignmentMembership(userId, data.assignmentId);
	if (!saveContentMatchesCondition(membership.condition, data)) {
		return yield* new AccessDeniedError({ assignmentId: data.assignmentId });
	}

	// nodes/edges arrive as JSON strings over the wire, but the columns are
	// drizzle mode:"json" which serializes on its own — storing the string
	// as-is would double-encode the value. Parse to arrays before writing.
	const nodesValue =
		data.nodes === undefined
			? undefined
			: data.nodes === null
				? null
				: yield* safeParseJson(data.nodes, [], Schema.Array(Schema.Any));
	const edgesValue =
		data.edges === undefined
			? undefined
			: data.edges === null
				? null
				: yield* safeParseJson(data.edges, [], Schema.Array(Schema.Any));

	const existingRows = yield* db
		.select({
			id: learnerMaps.id,
			status: learnerMaps.status,
			firstInteractionAt: learnerMaps.firstInteractionAt,
			configSelection: learnerMaps.configSelection,
			segmentConfigId: learnerMaps.segmentConfigId,
		})
		.from(learnerMaps)
		.where(
			and(
				eq(learnerMaps.assignmentId, data.assignmentId),
				eq(learnerMaps.userId, userId),
				isNull(learnerMaps.deletedAt),
			),
		)
		.orderBy(desc(learnerMaps.attempt))
		.limit(1);

	const existing = existingRows[0];

	// Record the treatment this attempt works through as soon as it starts. A
	// pinned or single-option assignment resolves without asking; a real choice
	// is recorded by chooseSegmentConfig before the canvas opens. A group-mapped
	// assignment forces the configuration mapped to the learner's study group.
	let selectionValues: {
		segmentConfigId?: string | null;
		configSelection?: "full" | "pinned" | "chosen";
		configChosenAt?: Date;
	} = {};
	const mapConfigIds = yield* liveMapConfigIds(assignment.goalMapId);
	const mappedConfigId = liveGroupConfigForStudyGroup(
		assignment.groupConfigIds,
		membership.studyGroup,
		mapConfigIds,
	);
	if (
		assignment.groupConfigIds &&
		(!mappedConfigId || membership.participant?.segmentConfigId !== mappedConfigId)
	) {
		return yield* new AccessDeniedError({ assignmentId: data.assignmentId });
	}
	const needsMappedSelection =
		mappedConfigId !== null &&
		(existing?.configSelection !== "pinned" || existing?.segmentConfigId !== mappedConfigId);
	if (needsMappedSelection) {
		selectionValues = {
			segmentConfigId: mappedConfigId,
			configSelection: "pinned",
			configChosenAt: new Date(),
		};
	} else if (!existing?.configSelection) {
		const storedAllowedConfigIds = Array.isArray(assignment.allowedConfigIds)
			? assignment.allowedConfigIds
			: [];
		const offer = effectiveSegmentationOffer(
			{
				allowedConfigIds: storedAllowedConfigIds,
				configPolicy: assignment.configPolicy,
				allowFullMap: assignment.allowFullMap,
			},
			mapConfigIds,
		);
		const resolution = resolveLearnerSegmentation({
			offer,
			offeredConfigIds: mapConfigIds,
			stored: { selection: null, configId: null },
			preTestRequired: false,
			groupConfigId: mappedConfigId,
		});
		if (resolution.status === "ready") {
			selectionValues = {
				segmentConfigId: resolution.configId,
				configSelection: resolution.selection,
				configChosenAt: new Date(),
			};
		}
	}

	if (existing) {
		if (existing.status === "submitted") {
			return yield* new LearnerMapAlreadySubmittedError({ learnerMapId: existing.id });
		}

		yield* db
			.update(learnerMaps)
			.set({
				...(nodesValue !== undefined && { nodes: nodesValue }),
				...(edgesValue !== undefined && { edges: edgesValue }),
				...(data.controlText !== undefined && {
					controlText: data.controlText,
				}),
				// First modification of the map: this is when building started.
				// Later saves keep the original timestamp.
				...(existing.firstInteractionAt === null && {
					firstInteractionAt: new Date(),
				}),
				...selectionValues,
			})
			.where(and(eq(learnerMaps.id, existing.id), isNull(learnerMaps.deletedAt)));

		return true;
	}

	const learnerMapId = randomString();
	yield* db.insert(learnerMaps).values({
		id: learnerMapId,
		assignmentId: data.assignmentId,
		goalMapId: assignment.goalMapId,
		kitId: assignment.kitId,
		userId,
		nodes: nodesValue ?? null,
		edges: edgesValue ?? null,
		controlText: data.controlText ?? null,
		status: "draft",
		firstInteractionAt: new Date(),
		attempt: 1,
		...selectionValues,
	});

	return true;
});

/**
 * Record the treatment a student picks after the pre-test. The choice is stored
 * once per attempt: asking for the same treatment again returns it, a different
 * one is refused, so a learner cannot drift between designs.
 */
export const chooseSegmentConfig = Effect.fn("chooseSegmentConfig")(function* (
	userId: string,
	input: ChooseSegmentConfigInput,
) {
	const db = yield* Database;

	const assignmentRows = yield* db
		.select({
			id: assignments.id,
			goalMapId: assignments.goalMapId,
			kitId: assignments.kitId,
			preTestFormId: assignments.preTestFormId,
			allowedConfigIds: assignments.allowedConfigIds,
			configPolicy: assignments.configPolicy,
			allowFullMap: assignments.allowFullMap,
			groupConfigIds: assignments.groupConfigIds,
		})
		.from(assignments)
		.where(and(eq(assignments.id, input.assignmentId), isNull(assignments.deletedAt)))
		.limit(1);
	const assignment = assignmentRows[0];
	if (!assignment) {
		return yield* new AssignmentNotFoundError({ assignmentId: input.assignmentId });
	}

	const membership = yield* requireAssignmentMembership(userId, input.assignmentId);
	if (!membership.condition) {
		return yield* new SegmentChoiceError({
			message: "Kelompok belajarmu belum diatur. Hubungi guru atau admin.",
			code: "STUDY_GROUP_REQUIRED",
		});
	}

	const mapConfigIds = yield* liveMapConfigIds(assignment.goalMapId);
	if (assignment.groupConfigIds) {
		return yield* new SegmentChoiceError({
			message: "Konfigurasi sudah ditentukan oleh kelompok belajarmu.",
			code: "GROUP_ASSIGNED",
		});
	}

	const storedAllowedConfigIds = Array.isArray(assignment.allowedConfigIds)
		? assignment.allowedConfigIds
		: [];
	const offer = effectiveSegmentationOffer(
		{
			allowedConfigIds: storedAllowedConfigIds,
			configPolicy: assignment.configPolicy,
			allowFullMap: assignment.allowFullMap,
		},
		mapConfigIds,
	);

	// A single-option assignment never goes through the chooser, so nothing may
	// be recorded for it; this closes the direct-API path around the UI.
	if (offer.configPolicy === "pinned") {
		return yield* new SegmentChoiceError({
			message: "Konfigurasi tugas ini sudah ditentukan guru.",
			code: "PINNED",
		});
	}

	if (assignment.preTestFormId) {
		const progressRows = yield* db
			.select({ status: formProgress.status })
			.from(formProgress)
			.where(
				and(
					eq(formProgress.formId, assignment.preTestFormId),
					eq(formProgress.userId, userId),
					isNull(formProgress.deletedAt),
				),
			)
			.limit(1);
		if (progressRows[0]?.status !== "completed") {
			return yield* new SegmentChoiceError({
				message: "Selesaikan pre-test sebelum memilih cara mengerjakan.",
				code: "PRE_TEST_REQUIRED",
			});
		}
	}

	const existingRows = yield* db
		.select({
			id: learnerMaps.id,
			status: learnerMaps.status,
			configSelection: learnerMaps.configSelection,
			segmentConfigId: learnerMaps.segmentConfigId,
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
	const existing = existingRows[0];

	if (existing?.status === "submitted") {
		return yield* new SegmentChoiceError({
			message: "Attempt ini sudah dikumpulkan.",
			code: "ALREADY_SUBMITTED",
		});
	}

	if (existing?.configSelection) {
		const sameChoice = input.configId
			? existing.segmentConfigId === input.configId
			: existing.configSelection === "full";
		if (sameChoice) {
			return { selection: existing.configSelection, configId: existing.segmentConfigId };
		}
		return yield* new SegmentChoiceError({
			message: "Pilihan sudah dicatat untuk attempt ini.",
			code: "ALREADY_CHOSEN",
		});
	}

	const allowedConfigIds = offer.allowedConfigIds;

	if (input.configId) {
		if (!allowedConfigIds.includes(input.configId)) {
			return yield* new SegmentChoiceError({
				message: "Konfigurasi itu tidak ditawarkan untuk tugas ini.",
				code: "NOT_OFFERED",
			});
		}
		const ownedRows = yield* db
			.select({ id: segmentConfigs.id })
			.from(segmentConfigs)
			.where(
				and(
					eq(segmentConfigs.id, input.configId),
					eq(segmentConfigs.goalMapId, assignment.goalMapId),
					isNull(segmentConfigs.deletedAt),
				),
			)
			.limit(1);
		if (!ownedRows[0]) {
			return yield* new SegmentChoiceError({
				message: "Konfigurasi itu tidak ditawarkan untuk tugas ini.",
				code: "NOT_OFFERED",
			});
		}
	} else if (!offer.allowFullMap) {
		return yield* new SegmentChoiceError({
			message: "Full Kit-Build tidak ditawarkan untuk tugas ini.",
			code: "NOT_OFFERED",
		});
	}

	const selection = input.configId ? "chosen" : "full";
	const now = new Date();
	if (existing) {
		yield* db
			.update(learnerMaps)
			.set({
				segmentConfigId: input.configId ?? null,
				configSelection: selection,
				configChosenAt: now,
			})
			.where(eq(learnerMaps.id, existing.id));
	} else {
		yield* db.insert(learnerMaps).values({
			id: randomString(),
			assignmentId: input.assignmentId,
			goalMapId: assignment.goalMapId,
			kitId: assignment.kitId,
			userId,
			nodes: null,
			edges: null,
			status: "draft",
			attempt: 1,
			segmentConfigId: input.configId ?? null,
			configSelection: selection,
			configChosenAt: now,
		});
	}

	return { selection, configId: input.configId ?? null };
});

export const submitLearnerMap = Effect.fn("submitLearnerMap")(function* (
	userId: string,
	input: SubmitLearnerMapInput,
) {
	const db = yield* Database;

	yield* requireAssignmentCondition(userId, input.assignmentId, "concept_map");

	const learnerMapRows = yield* db
		.select()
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

	const learnerMap = learnerMapRows[0];
	if (!learnerMap) {
		return yield* new LearnerMapNotFoundError({ assignmentId: input.assignmentId, userId });
	}

	if (learnerMap.status === "submitted") {
		return yield* new LearnerMapAlreadySubmittedError({ learnerMapId: learnerMap.id });
	}

	const assignmentRows = yield* db
		.select({
			goalMapId: assignments.goalMapId,
			postTestFormId: assignments.postTestFormId,
			delayedPostTestFormId: assignments.delayedPostTestFormId,
			delayedPostTestDelayDays: assignments.delayedPostTestDelayDays,
		})
		.from(assignments)
		.where(and(eq(assignments.id, input.assignmentId), isNull(assignments.deletedAt)))
		.limit(1);

	const assignment = assignmentRows[0];
	if (!assignment) {
		return yield* new AssignmentNotFoundError({ assignmentId: input.assignmentId });
	}

	const goalMapRows = yield* db
		.select({ nodes: goalMaps.nodes, edges: goalMaps.edges })
		.from(goalMaps)
		.where(and(eq(goalMaps.id, assignment.goalMapId), isNull(goalMaps.deletedAt)))
		.limit(1);

	const goalMap = goalMapRows[0];
	if (!goalMap) {
		return yield* new GoalMapNotFoundError({ goalMapId: assignment.goalMapId });
	}

	const [goalMapNodes, goalMapEdges, learnerNodes, learnerEdges] = yield* Effect.all([
		safeParseJson(goalMap.nodes, [], Schema.Array(NodeSchema)),
		safeParseJson(goalMap.edges, [], Schema.Array(EdgeSchema)),
		safeParseJson(learnerMap.nodes, [], Schema.Array(NodeSchema)),
		safeParseJson(learnerMap.edges, [], Schema.Array(EdgeSchema)),
	]);

	const diagnosis = compareMaps(goalMapNodes, goalMapEdges, learnerNodes, learnerEdges);

	const treatment = {
		segmentConfigId: learnerMap.segmentConfigId,
		configSelection: learnerMap.configSelection,
	};
	const completedTreatmentCounts = recordCompletedAttempt(
		readCompletedTreatmentCounts(learnerMap.completedTreatmentCounts),
		treatment,
	);
	const completedTreatmentScores = recordCompletedScore(
		readCompletedTreatmentScores(learnerMap.completedTreatmentScores),
		treatment,
		diagnosis.score,
	);

	yield* db
		.update(learnerMaps)
		.set({
			status: "submitted",
			submittedAt: new Date(),
			completedTreatmentCounts,
			completedTreatmentScores,
		})
		.where(and(eq(learnerMaps.id, learnerMap.id), eq(learnerMaps.status, "draft")));

	const updatedRow = yield* db
		.select({ status: learnerMaps.status })
		.from(learnerMaps)
		.where(and(eq(learnerMaps.id, learnerMap.id), isNull(learnerMaps.deletedAt)))
		.limit(1);

	if (updatedRow[0]?.status !== "submitted") {
		return yield* new LearnerMapAlreadySubmittedError({ learnerMapId: learnerMap.id });
	}

	const diagnosisId = randomString();
	yield* db.insert(diagnoses).values({
		id: diagnosisId,
		goalMapId: learnerMap.goalMapId,
		learnerMapId: learnerMap.id,
		summary: `Correct: ${diagnosis.correct.length}, Missing: ${diagnosis.missing.length}, Excessive: ${diagnosis.excessive.length}`,
		perLink: diagnosis,
		score: diagnosis.score,
		rubricVersion: "1.0",
	});

	return {
		diagnosisId,
		diagnosis,
	};
});

export const startNewAttempt = Effect.fn("startNewAttempt")(function* (
	userId: string,
	input: StartNewAttemptInput,
) {
	const db = yield* Database;

	const existingRows = yield* db
		.select()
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

	const existing = existingRows[0];
	if (!existing) {
		return yield* new NoPreviousAttemptError({ assignmentId: input.assignmentId });
	}

	if (existing.status !== "submitted") {
		return yield* new PreviousAttemptNotSubmittedError({ learnerMapId: existing.id });
	}

	const membership = yield* requireAssignmentMembership(userId, input.assignmentId);
	if (!membership.condition) {
		return yield* new SegmentChoiceError({
			message: "Kelompok belajarmu belum diatur. Hubungi guru atau admin.",
			code: "STUDY_GROUP_REQUIRED",
		});
	}
	const assignmentRows = yield* db
		.select({
			goalMapId: assignments.goalMapId,
			allowedConfigIds: assignments.allowedConfigIds,
			configPolicy: assignments.configPolicy,
			allowFullMap: assignments.allowFullMap,
			groupConfigIds: assignments.groupConfigIds,
		})
		.from(assignments)
		.where(and(eq(assignments.id, input.assignmentId), isNull(assignments.deletedAt)))
		.limit(1);
	const assignment = assignmentRows[0];
	if (!assignment) {
		return yield* new AssignmentNotFoundError({ assignmentId: input.assignmentId });
	}

	let selectionValues: {
		segmentConfigId: string | null;
		configSelection: "full" | "chosen" | "pinned" | null;
		configChosenAt: Date | null;
	} = { segmentConfigId: null, configSelection: null, configChosenAt: null };

	const mapConfigIds = yield* liveMapConfigIds(assignment.goalMapId);
	const mappedConfigId = liveGroupConfigForStudyGroup(
		assignment.groupConfigIds,
		membership.studyGroup,
		mapConfigIds,
	);
	if (
		assignment.groupConfigIds &&
		(!mappedConfigId || membership.participant?.segmentConfigId !== mappedConfigId)
	) {
		return yield* new SegmentChoiceError({
			message: "Konfigurasi penelitian tidak tersedia.",
			code: "GROUP_ASSIGNED",
		});
	}
	if (mappedConfigId) {
		if (input.configId !== undefined && input.configId !== mappedConfigId) {
			return yield* new SegmentChoiceError({
				message: "Konfigurasi sudah ditentukan oleh kelompok belajarmu.",
				code: "GROUP_ASSIGNED",
			});
		}
		selectionValues = {
			segmentConfigId: mappedConfigId,
			configSelection: "pinned",
			configChosenAt: new Date(),
		};
	} else if (input.configId !== undefined) {
		const storedAllowedConfigIds = Array.isArray(assignment.allowedConfigIds)
			? assignment.allowedConfigIds
			: [];
		const offer = effectiveSegmentationOffer(
			{
				allowedConfigIds: storedAllowedConfigIds,
				configPolicy: assignment.configPolicy,
				allowFullMap: assignment.allowFullMap,
			},
			mapConfigIds,
		);
		const offeredConfigIds = offer.allowedConfigIds.filter((id) => mapConfigIds.includes(id));

		if (input.configId === null) {
			if (!offer.allowFullMap) {
				return yield* new SegmentChoiceError({
					message: "Full Kit-Build tidak ditawarkan untuk tugas ini.",
					code: "NOT_OFFERED",
				});
			}
			selectionValues = {
				segmentConfigId: null,
				configSelection: "full",
				configChosenAt: new Date(),
			};
		} else {
			if (!offeredConfigIds.includes(input.configId)) {
				return yield* new SegmentChoiceError({
					message: "Konfigurasi itu tidak ditawarkan untuk tugas ini.",
					code: "NOT_OFFERED",
				});
			}
			selectionValues = {
				segmentConfigId: input.configId,
				configSelection: "chosen",
				configChosenAt: new Date(),
			};
		}
	}

	// Each attempt keeps its own row so earlier submissions (map, diagnosis,
	// score, treatment) remain in Static Analyzer and thesis exports. The new
	// draft carries the completed-treatment summaries forward so the chooser
	// and result page still know what the learner already did.
	yield* db.insert(learnerMaps).values({
		id: randomString(),
		assignmentId: input.assignmentId,
		goalMapId: existing.goalMapId,
		kitId: existing.kitId,
		userId,
		nodes: null,
		edges: null,
		controlText: null,
		firstInteractionAt: null,
		status: "draft",
		attempt: existing.attempt + 1,
		...selectionValues,
		completedTreatmentCounts: existing.completedTreatmentCounts ?? {},
		completedTreatmentScores: existing.completedTreatmentScores ?? {},
	});

	return true;
});

export const submitControlText = Effect.fn("submitControlText")(function* (
	userId: string,
	input: SubmitControlTextInput,
) {
	const db = yield* Database;

	const assignmentRows = yield* db
		.select({
			id: assignments.id,
			goalMapId: assignments.goalMapId,
			kitId: assignments.kitId,
			postTestFormId: assignments.postTestFormId,
			delayedPostTestFormId: assignments.delayedPostTestFormId,
			delayedPostTestDelayDays: assignments.delayedPostTestDelayDays,
		})
		.from(assignments)
		.where(and(eq(assignments.id, input.assignmentId), isNull(assignments.deletedAt)))
		.limit(1);

	const assignment = assignmentRows[0];
	if (!assignment) {
		return yield* new AssignmentNotFoundError({ assignmentId: input.assignmentId });
	}

	yield* requireAssignmentCondition(userId, input.assignmentId, "summarizing");

	const existingRows = yield* db
		.select({ id: learnerMaps.id, status: learnerMaps.status })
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

	const existing = existingRows[0];
	if (existing?.status === "submitted") {
		return yield* new LearnerMapAlreadySubmittedError({ learnerMapId: existing.id });
	}

	if (existing) {
		yield* db
			.update(learnerMaps)
			.set({
				controlText: input.text,
				status: "submitted",
				submittedAt: new Date(),
			})
			.where(and(eq(learnerMaps.id, existing.id), eq(learnerMaps.status, "draft")));

		const updatedRow = yield* db
			.select({ status: learnerMaps.status })
			.from(learnerMaps)
			.where(and(eq(learnerMaps.id, existing.id), isNull(learnerMaps.deletedAt)))
			.limit(1);

		if (updatedRow[0]?.status !== "submitted") {
			return yield* new LearnerMapAlreadySubmittedError({ learnerMapId: existing.id });
		}
	} else {
		const learnerMapId = randomString();
		yield* db.insert(learnerMaps).values({
			id: learnerMapId,
			assignmentId: input.assignmentId,
			goalMapId: assignment.goalMapId,
			kitId: assignment.kitId,
			userId,
			controlText: input.text,
			nodes: null,
			edges: null,
			status: "submitted",
			attempt: 1,
			submittedAt: new Date(),
		});
	}

	return true;
});

// Upper bound for one reported stay on a segment. The client reports elapsed
// wall-clock time, so a tab left open overnight would otherwise dwarf every
// real measurement.
const MAX_SEGMENT_STAY_MS = 15 * 60 * 1000;

/**
 * Log that the learner worked a segment: bump its visit count and add the time
 * spent since the previous segment switch. Rows are per assignment + learner +
 * segment + attempt, so each attempt keeps its own compliance and timing data
 * even when a learner repeats the same configuration.
 */
export const recordSegmentActivity = Effect.fn("recordSegmentActivity")(function* (
	userId: string,
	data: RecordSegmentActivityInput,
) {
	const db = yield* Database;

	const assignmentRows = yield* db
		.select({
			id: assignments.id,
			goalMapId: assignments.goalMapId,
			groupConfigIds: assignments.groupConfigIds,
		})
		.from(assignments)
		.where(and(eq(assignments.id, data.assignmentId), isNull(assignments.deletedAt)))
		.limit(1);
	const assignment = assignmentRows[0];
	if (!assignment) {
		return yield* new AssignmentNotFoundError({ assignmentId: data.assignmentId });
	}

	// Segment timing belongs to the concept-map (experiment) condition; a
	// control or unassigned learner has no segment bar to log time against.
	const { participant } = yield* requireAssignmentCondition(
		userId,
		data.assignmentId,
		"concept_map",
	);
	if (assignment.groupConfigIds && !participant)
		return yield* new AccessDeniedError({ assignmentId: data.assignmentId });

	// The segment must belong to this assignment's goal map: a client could
	// otherwise log time against another map's segment and skew per-segment
	// comparisons.
	const segmentRows = yield* db
		.select({ id: mapSegments.id })
		.from(mapSegments)
		.where(
			and(
				eq(mapSegments.id, data.segmentId),
				participant ? eq(mapSegments.configId, participant.segmentConfigId) : undefined,
				eq(mapSegments.goalMapId, assignment.goalMapId),
				isNull(mapSegments.deletedAt),
			),
		)
		.limit(1);
	if (!segmentRows[0]) {
		return yield* new SegmentNotFoundError({ segmentId: data.segmentId });
	}

	// The latest learner map is the attempt currently open. Falling back to 1
	// covers stays logged before the first draft row exists.
	const latestAttemptRows = yield* db
		.select({ attempt: learnerMaps.attempt })
		.from(learnerMaps)
		.where(
			and(
				eq(learnerMaps.assignmentId, data.assignmentId),
				eq(learnerMaps.userId, userId),
				isNull(learnerMaps.deletedAt),
			),
		)
		.orderBy(desc(learnerMaps.attempt))
		.limit(1);
	const attempt = latestAttemptRows[0]?.attempt ?? 1;

	const durationMs = Math.min(Math.max(0, Math.round(data.durationMs)), MAX_SEGMENT_STAY_MS);
	const now = new Date();

	yield* db
		.insert(segmentActivity)
		.values({
			id: randomString(),
			assignmentId: data.assignmentId,
			userId,
			segmentId: data.segmentId,
			attempt,
			visits: 1,
			totalMs: durationMs,
			firstViewedAt: now,
			lastViewedAt: now,
		})
		.onConflictDoUpdate({
			target: [
				segmentActivity.assignmentId,
				segmentActivity.userId,
				segmentActivity.segmentId,
				segmentActivity.attempt,
			],
			set: {
				visits: sql`${segmentActivity.visits} + 1`,
				totalMs: sql`${segmentActivity.totalMs} + ${durationMs}`,
				lastViewedAt: now,
			},
		});

	return true;
});
