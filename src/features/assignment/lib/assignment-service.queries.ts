import { and, desc, eq, inArray, isNull, isNotNull, sql } from "drizzle-orm";
import { Effect } from "effect";

import { readGroupConfigMap } from "@/lib/study-group-config";
import { Database } from "@/server/db/client";
import {
	assignments,
	assignmentTargets,
	formResponses,
	forms,
	goalMaps,
	learnerMaps,
	mapSegments,
	segmentConfigs,
	studyParticipants,
} from "@/server/db/schema/app-schema";
import { cohortMembers, cohorts, user } from "@/server/db/schema/auth-schema";

import { AssignmentNotFoundError } from "./assignment-service.shared";

export const listTeacherAssignments = Effect.fn("listTeacherAssignments")(function* () {
	const db = yield* Database;
	const rows = yield* db
		.select({
			id: assignments.id,
			title: assignments.title,
			description: assignments.description,
			goalMapId: assignments.goalMapId,
			kitId: assignments.kitId,
			startDate: assignments.startDate,
			dueAt: assignments.dueAt,
			preTestFormId: assignments.preTestFormId,
			postTestFormId: assignments.postTestFormId,
			delayedPostTestFormId: assignments.delayedPostTestFormId,
			questionnaireFormId: assignments.questionnaireFormId,
			tamFormId: assignments.tamFormId,
			delayedPostTestDelayDays: assignments.delayedPostTestDelayDays,
			createdAt: assignments.createdAt,
			updatedAt: assignments.updatedAt,
			goalMapTitle: sql<string | null>`goal_maps.title`.as("goal_map_title"),
			goalMapDescription: sql<string | null>`goal_maps.description`.as(
				"goal_map_description",
			),
		})
		.from(assignments)
		.leftJoin(goalMaps, and(eq(assignments.goalMapId, goalMaps.id), isNull(goalMaps.deletedAt)))
		.where(isNull(assignments.deletedAt))
		.orderBy(desc(assignments.createdAt));

	if (rows.length === 0) {
		return [];
	}

	const assignmentIds = rows.map((row) => row.id);

	const targets = yield* db
		.select({
			assignmentId: assignmentTargets.assignmentId,
			cohortId: assignmentTargets.cohortId,
			userId: assignmentTargets.userId,
		})
		.from(assignmentTargets)
		.where(
			and(
				inArray(assignmentTargets.assignmentId, assignmentIds),
				isNull(assignmentTargets.deletedAt),
			),
		);

	const cohortIds = Array.from(
		new Set(
			targets.reduce<string[]>((acc, target) => {
				if (target.cohortId !== null) acc.push(target.cohortId);
				return acc;
			}, []),
		),
	);

	const directUserIds = Array.from(
		new Set(
			targets.reduce<string[]>((acc, target) => {
				if (target.userId !== null) acc.push(target.userId);
				return acc;
			}, []),
		),
	);

	const cohortRows =
		cohortIds.length > 0
			? yield* db
					.select({ id: cohorts.id, name: cohorts.name })
					.from(cohorts)
					.where(and(inArray(cohorts.id, cohortIds), isNull(cohorts.deletedAt)))
			: [];

	const cohortMemberRows =
		cohortIds.length > 0
			? yield* db
					.select({ cohortId: cohortMembers.cohortId, userId: cohortMembers.userId })
					.from(cohortMembers)
					.where(
						and(
							inArray(cohortMembers.cohortId, cohortIds),
							isNull(cohortMembers.deletedAt),
						),
					)
			: [];

	const directUsers =
		directUserIds.length > 0
			? yield* db
					.select({ id: user.id, name: user.name, email: user.email })
					.from(user)
					.where(and(inArray(user.id, directUserIds), isNull(user.deletedAt)))
			: [];

	const submittedRows = yield* db
		.select({ assignmentId: learnerMaps.assignmentId, userId: learnerMaps.userId })
		.from(learnerMaps)
		.where(
			and(
				inArray(learnerMaps.assignmentId, assignmentIds),
				eq(learnerMaps.status, "submitted"),
				isNotNull(learnerMaps.submittedAt),
				isNull(learnerMaps.deletedAt),
			),
		);

	const formIds = Array.from(
		new Set(
			rows.reduce<string[]>((acc, row) => {
				const ids = [
					row.preTestFormId,
					row.postTestFormId,
					row.delayedPostTestFormId,
					row.questionnaireFormId,
					row.tamFormId,
				];
				for (const id of ids) {
					if (id !== null) acc.push(id);
				}
				return acc;
			}, []),
		),
	);

	const formResponsesRows =
		formIds.length > 0
			? yield* db
					.select({ formId: formResponses.formId, userId: formResponses.userId })
					.from(formResponses)
					.where(
						and(
							inArray(formResponses.formId, formIds),
							isNull(formResponses.deletedAt),
						),
					)
			: [];

	const cohortById = new Map(cohortRows.map((cohort) => [cohort.id, cohort]));
	const directUserById = new Map(directUsers.map((directUser) => [directUser.id, directUser]));
	const membersByCohort = new Map<string, Set<string>>();
	for (const member of cohortMemberRows) {
		const existing = membersByCohort.get(member.cohortId);
		if (existing) {
			existing.add(member.userId);
			continue;
		}
		membersByCohort.set(member.cohortId, new Set([member.userId]));
	}

	const submittedByAssignment = new Map<string, Set<string>>();
	for (const submitted of submittedRows) {
		const existing = submittedByAssignment.get(submitted.assignmentId);
		if (existing) {
			existing.add(submitted.userId);
			continue;
		}
		submittedByAssignment.set(submitted.assignmentId, new Set([submitted.userId]));
	}

	const responsesByFormId = new Map<string, Set<string>>();
	for (const response of formResponsesRows) {
		const existing = responsesByFormId.get(response.formId);
		if (existing) {
			existing.add(response.userId);
			continue;
		}
		responsesByFormId.set(response.formId, new Set([response.userId]));
	}

	const targetsByAssignment = new Map<string, typeof targets>();
	for (const target of targets) {
		const existing = targetsByAssignment.get(target.assignmentId);
		if (existing) {
			existing.push(target);
			continue;
		}
		targetsByAssignment.set(target.assignmentId, [target]);
	}

	return rows.map((row) => {
		const assignmentTargetsForRow = targetsByAssignment.get(row.id) ?? [];
		const assignedUserIds = new Set<string>();
		const assignedCohorts: Array<{ id: string; name: string; memberCount: number }> = [];
		const assignedUsers: Array<{ id: string; name: string; email: string }> = [];

		for (const target of assignmentTargetsForRow) {
			if (target.userId) {
				assignedUserIds.add(target.userId);
				const directUser = directUserById.get(target.userId);
				if (
					directUser &&
					!assignedUsers.some((assignedUser) => assignedUser.id === directUser.id)
				) {
					assignedUsers.push(directUser);
				}
			}
			if (target.cohortId) {
				const members = membersByCohort.get(target.cohortId);
				if (members) {
					for (const memberId of members) {
						assignedUserIds.add(memberId);
					}
				}
				const cohort = cohortById.get(target.cohortId);
				if (
					cohort &&
					!assignedCohorts.some((assignedCohort) => assignedCohort.id === cohort.id)
				) {
					assignedCohorts.push({
						id: cohort.id,
						name: cohort.name,
						memberCount: members?.size ?? 0,
					});
				}
			}
		}

		const submittedUserIds = submittedByAssignment.get(row.id) ?? new Set<string>();
		const submittedStudents = Array.from(assignedUserIds).filter((assignedUserId) =>
			submittedUserIds.has(assignedUserId),
		).length;
		const totalStudents = assignedUserIds.size;
		const allSubmitted = totalStudents > 0 && submittedStudents >= totalStudents;

		const preTestSubmitted = row.preTestFormId
			? Array.from(assignedUserIds).filter((assignedUserId) =>
					(responsesByFormId.get(row.preTestFormId ?? "") ?? new Set<string>()).has(
						assignedUserId,
					),
				).length
			: null;
		const postTestSubmitted = row.postTestFormId
			? Array.from(assignedUserIds).filter((assignedUserId) =>
					(responsesByFormId.get(row.postTestFormId ?? "") ?? new Set<string>()).has(
						assignedUserId,
					),
				).length
			: null;
		const delayedPostTestSubmitted = row.delayedPostTestFormId
			? Array.from(assignedUserIds).filter((assignedUserId) =>
					(
						responsesByFormId.get(row.delayedPostTestFormId ?? "") ?? new Set<string>()
					).has(assignedUserId),
				).length
			: null;

		return {
			...row,
			startDate: row.startDate?.getTime(),
			dueAt: row.dueAt?.getTime(),
			createdAt: row.createdAt?.getTime(),
			updatedAt: row.updatedAt?.getTime(),
			assignedCohorts,
			assignedUsers,
			totalStudents,
			submittedStudents,
			allSubmitted,
			preTestSubmitted,
			postTestSubmitted,
			delayedPostTestSubmitted,
		};
	});
});

export const getAvailableCohorts = Effect.fn("getAvailableCohorts")(function* () {
	const db = yield* Database;

	const cohortRows = yield* db
		.select({
			id: cohorts.id,
			name: cohorts.name,
			description: cohorts.description,
			memberCount: sql<number>`COUNT(${cohortMembers.id})`,
		})
		.from(cohorts)
		.leftJoin(
			cohortMembers,
			and(eq(cohortMembers.cohortId, cohorts.id), isNull(cohortMembers.deletedAt)),
		)
		.where(isNull(cohorts.deletedAt))
		.groupBy(cohorts.id, cohorts.name, cohorts.description)
		.orderBy(cohorts.name);

	return cohortRows.map((row) => ({
		...row,
		memberCount: Number(row.memberCount ?? 0),
	}));
});

export const getAvailableUsers = Effect.fn("getAvailableUsers")(function* () {
	const db = yield* Database;
	const rows = yield* db
		.select({
			id: user.id,
			name: user.name,
			email: user.email,
			role: user.role,
		})
		.from(user)
		.where(isNull(user.deletedAt))
		.orderBy(user.name);

	return rows;
});

export const getTeacherGoalMaps = Effect.fn("getTeacherGoalMaps")(function* () {
	const db = yield* Database;
	const rows = yield* db
		.select({
			id: goalMaps.id,
			title: goalMaps.title,
			description: goalMaps.description,
			createdAt: goalMaps.createdAt,
			updatedAt: goalMaps.updatedAt,
		})
		.from(goalMaps)
		.where(isNull(goalMaps.deletedAt))
		.orderBy(desc(goalMaps.updatedAt));

	return rows.map((row) => ({
		...row,
		createdAt: row.createdAt?.getTime(),
		updatedAt: row.updatedAt?.getTime(),
	}));
});

export const getAssignmentByPreTestFormId = Effect.fn("getAssignmentByPreTestFormId")(function* (
	formId: string,
) {
	const db = yield* Database;

	const rows = yield* db
		.select()
		.from(assignments)
		.where(and(eq(assignments.preTestFormId, formId), isNull(assignments.deletedAt)))
		.limit(1);

	return rows[0] ?? null;
});

export const getAssignmentById = Effect.fn("getAssignmentById")(function* (assignmentId: string) {
	const db = yield* Database;

	const rows = yield* db
		.select({
			id: assignments.id,
			goalMapId: assignments.goalMapId,
			kitId: assignments.kitId,
			title: assignments.title,
			description: assignments.description,
			readingMaterial: assignments.readingMaterial,
			timeLimitMinutes: assignments.timeLimitMinutes,
			startDate: assignments.startDate,
			dueAt: assignments.dueAt,
			preTestFormId: assignments.preTestFormId,
			postTestFormId: assignments.postTestFormId,
			delayedPostTestFormId: assignments.delayedPostTestFormId,
			questionnaireFormId: assignments.questionnaireFormId,
			tamFormId: assignments.tamFormId,
			delayedPostTestDelayDays: assignments.delayedPostTestDelayDays,
			allowedConfigIds: assignments.allowedConfigIds,
			configPolicy: assignments.configPolicy,
			allowFullMap: assignments.allowFullMap,
			groupConfigIds: assignments.groupConfigIds,
			studyLocked:
				sql<boolean>`(${assignments.groupConfigIds} is not null and (exists (select 1 from ${studyParticipants} where ${studyParticipants.assignmentId} = ${assignments.id}) or exists (select 1 from ${learnerMaps} where ${learnerMaps.assignmentId} = ${assignments.id}) or exists (select 1 from ${formResponses} where ${formResponses.assignmentId} = ${assignments.id})))`.mapWith(
					Boolean,
				),
			createdBy: assignments.createdBy,
			createdAt: assignments.createdAt,
			updatedAt: assignments.updatedAt,
			goalMapTitle: sql<string | null>`goal_maps.title`.as("goal_map_title"),
		})
		.from(assignments)
		.leftJoin(goalMaps, and(eq(assignments.goalMapId, goalMaps.id), isNull(goalMaps.deletedAt)))
		.where(and(eq(assignments.id, assignmentId), isNull(assignments.deletedAt)))
		.limit(1);

	if (rows.length === 0) {
		return yield* new AssignmentNotFoundError({ assignmentId });
	}

	const assignment = rows[0];

	// The offered configurations as the detail page shows them: the ids stored
	// on the assignment, in the order the teacher picked them.
	const allowedConfigIds = Array.isArray(assignment.allowedConfigIds)
		? assignment.allowedConfigIds.filter((id): id is string => typeof id === "string")
		: [];
	const groupConfigIds = readGroupConfigMap(assignment.groupConfigIds);
	const mappedConfigIds = [groupConfigIds?.experiment, groupConfigIds?.control].filter(
		(id): id is string => typeof id === "string",
	);
	const configIdsToLoad = Array.from(new Set([...allowedConfigIds, ...mappedConfigIds]));
	const allowedConfigRows =
		configIdsToLoad.length > 0
			? yield* db
					.select({ id: segmentConfigs.id, name: segmentConfigs.name })
					.from(segmentConfigs)
					.where(
						and(
							inArray(segmentConfigs.id, configIdsToLoad),
							isNull(segmentConfigs.deletedAt),
						),
					)
			: [];
	const segmentConfigRows =
		configIdsToLoad.length > 0
			? yield* db
					.select({ configId: mapSegments.configId })
					.from(mapSegments)
					.where(
						and(
							inArray(mapSegments.configId, configIdsToLoad),
							isNull(mapSegments.deletedAt),
						),
					)
			: [];
	const configSummaryById = new Map(
		allowedConfigRows.map((config) => [
			config.id,
			{
				id: config.id,
				name: config.name,
				segmentCount: segmentConfigRows.filter((row) => row.configId === config.id).length,
			},
		]),
	);
	const allowedConfigs = allowedConfigIds.flatMap((id) => {
		const config = configSummaryById.get(id);
		return config ? [config] : [];
	});
	const groupConfigs = {
		experiment: groupConfigIds?.experiment
			? (configSummaryById.get(groupConfigIds.experiment) ?? null)
			: null,
		control: groupConfigIds?.control
			? (configSummaryById.get(groupConfigIds.control) ?? null)
			: null,
	};

	const formIds = [
		assignment.preTestFormId,
		assignment.postTestFormId,
		assignment.delayedPostTestFormId,
		assignment.questionnaireFormId,
		assignment.tamFormId,
	].filter((id): id is string => id !== null);

	const formDetails =
		formIds.length > 0
			? yield* db
					.select({
						id: forms.id,
						title: forms.title,
						description: forms.description,
						type: forms.type,
						status: forms.status,
					})
					.from(forms)
					.where(and(inArray(forms.id, formIds), isNull(forms.deletedAt)))
			: [];

	const formMap = new Map(formDetails.map((f) => [f.id, f]));

	const targets = yield* db
		.select({
			cohortId: assignmentTargets.cohortId,
			userId: assignmentTargets.userId,
		})
		.from(assignmentTargets)
		.where(
			and(
				eq(assignmentTargets.assignmentId, assignmentId),
				isNull(assignmentTargets.deletedAt),
			),
		);

	const targetCohortIds = targets
		.map((t) => t.cohortId)
		.filter((id): id is string => id !== null);
	const targetUserIds = targets.map((t) => t.userId).filter((id): id is string => id !== null);

	const cohortRows =
		targetCohortIds.length > 0
			? yield* db
					.select({ id: cohorts.id, name: cohorts.name })
					.from(cohorts)
					.where(and(inArray(cohorts.id, targetCohortIds), isNull(cohorts.deletedAt)))
			: [];

	const cohortMemberRows =
		targetCohortIds.length > 0
			? yield* db
					.select({ cohortId: cohortMembers.cohortId, userId: cohortMembers.userId })
					.from(cohortMembers)
					.where(
						and(
							inArray(cohortMembers.cohortId, targetCohortIds),
							isNull(cohortMembers.deletedAt),
						),
					)
			: [];

	const directUserRows =
		targetUserIds.length > 0
			? yield* db
					.select({ id: user.id, name: user.name, email: user.email })
					.from(user)
					.where(and(inArray(user.id, targetUserIds), isNull(user.deletedAt)))
			: [];

	const assignedUserIds = new Set<string>();
	const membersByCohort = new Map<string, Set<string>>();
	for (const member of cohortMemberRows) {
		const existing = membersByCohort.get(member.cohortId);
		if (existing) {
			existing.add(member.userId);
		} else {
			membersByCohort.set(member.cohortId, new Set([member.userId]));
		}
	}

	const assignedCohorts: Array<{ id: string; name: string; memberCount: number }> = [];
	for (const target of targets) {
		if (target.cohortId) {
			const members = membersByCohort.get(target.cohortId);
			if (members) {
				for (const memberId of members) {
					assignedUserIds.add(memberId);
				}
			}
			const cohort = cohortRows.find((c) => c.id === target.cohortId);
			if (cohort && !assignedCohorts.some((ac) => ac.id === cohort.id)) {
				assignedCohorts.push({
					id: cohort.id,
					name: cohort.name,
					memberCount: members?.size ?? 0,
				});
			}
		}
		if (target.userId) {
			assignedUserIds.add(target.userId);
		}
	}

	const cohortOnlyUserIds = Array.from(assignedUserIds).filter(
		(id) => !directUserRows.some((u) => u.id === id),
	);
	const cohortOnlyUserRows =
		cohortOnlyUserIds.length > 0
			? yield* db
					.select({ id: user.id, name: user.name, email: user.email })
					.from(user)
					.where(and(inArray(user.id, cohortOnlyUserIds), isNull(user.deletedAt)))
			: [];

	const cohortNameByUserId = new Map<string, string>();
	for (const target of targets) {
		if (!target.cohortId) continue;
		const cohort = cohortRows.find((c) => c.id === target.cohortId);
		const members = membersByCohort.get(target.cohortId);
		if (!cohort || !members) continue;
		for (const memberId of members) {
			if (!cohortNameByUserId.has(memberId)) {
				cohortNameByUserId.set(memberId, cohort.name);
			}
		}
	}

	const allAssignedUsers = [
		...directUserRows.map((u) => ({ ...u, cohortName: null })),
		...cohortOnlyUserRows.map((u) => ({
			...u,
			cohortName: cohortNameByUserId.get(u.id) ?? null,
		})),
	].sort((a, b) => a.name.localeCompare(b.name));

	const learnerMapRows = yield* db
		.select({
			userId: learnerMaps.userId,
			status: learnerMaps.status,
			attempt: learnerMaps.attempt,
			submittedAt: learnerMaps.submittedAt,
		})
		.from(learnerMaps)
		.where(and(eq(learnerMaps.assignmentId, assignmentId), isNull(learnerMaps.deletedAt)))
		.orderBy(learnerMaps.attempt);

	// The page shows one state per student; with several attempts, use the
	// latest attempt's status/submission time.
	const latestLearnerMapByUser = new Map<string, (typeof learnerMapRows)[number]>();
	for (const row of learnerMapRows) {
		latestLearnerMapByUser.set(row.userId, row);
	}
	const latestLearnerMapRows = Array.from(latestLearnerMapByUser.values());

	const submittedUserIds = new Set(
		learnerMapRows
			.filter((lm) => lm.status === "submitted" && lm.submittedAt !== null)
			.map((lm) => lm.userId),
	);
	const totalStudents = assignedUserIds.size;
	const submittedStudents = Array.from(assignedUserIds).filter((id) =>
		submittedUserIds.has(id),
	).length;

	const formResponseRows =
		formIds.length > 0
			? yield* db
					.select({ formId: formResponses.formId, userId: formResponses.userId })
					.from(formResponses)
					.where(
						and(
							inArray(formResponses.formId, formIds),
							isNull(formResponses.deletedAt),
						),
					)
			: [];

	const responsesByFormId = new Map<string, Set<string>>();
	for (const response of formResponseRows) {
		const existing = responsesByFormId.get(response.formId);
		if (existing) {
			existing.add(response.userId);
		} else {
			responsesByFormId.set(response.formId, new Set([response.userId]));
		}
	}

	const countFormResponses = (formId: string | null) =>
		formId
			? Array.from(assignedUserIds).filter((uid) =>
					(responsesByFormId.get(formId) ?? new Set<string>()).has(uid),
				).length
			: null;

	return {
		...assignment,
		groupConfigIds,
		allowedConfigs,
		groupConfigs,
		preTestForm: assignment.preTestFormId
			? (formMap.get(assignment.preTestFormId) ?? null)
			: null,
		postTestForm: assignment.postTestFormId
			? (formMap.get(assignment.postTestFormId) ?? null)
			: null,
		delayedPostTestForm: assignment.delayedPostTestFormId
			? (formMap.get(assignment.delayedPostTestFormId) ?? null)
			: null,
		questionnaireForm: assignment.questionnaireFormId
			? (formMap.get(assignment.questionnaireFormId) ?? null)
			: null,
		tamForm: assignment.tamFormId ? (formMap.get(assignment.tamFormId) ?? null) : null,
		totalStudents,
		submittedStudents,
		assignedCohorts,
		assignedUsers: allAssignedUsers,
		learnerMaps: latestLearnerMapRows.map((lm) => ({
			userId: lm.userId,
			status: lm.status,
			attempt: lm.attempt,
			submittedAt: lm.submittedAt?.getTime() ?? null,
		})),
		preTestSubmitted: countFormResponses(assignment.preTestFormId),
		postTestSubmitted: countFormResponses(assignment.postTestFormId),
		delayedPostTestSubmitted: countFormResponses(assignment.delayedPostTestFormId),
		questionnaireSubmitted: countFormResponses(assignment.questionnaireFormId),
		tamSubmitted: countFormResponses(assignment.tamFormId),
	};
});
