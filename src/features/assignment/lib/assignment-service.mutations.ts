import { and, asc, eq, inArray, isNotNull, isNull, ne, or } from "drizzle-orm";
import { Effect, Schema } from "effect";

import { GoalMapNotFoundError } from "@/lib/errors";
import { readGroupConfigMap } from "@/lib/study-group-config";
import { randomString, safeParseJson } from "@/lib/utils";
import { Database } from "@/server/db/client";
import {
	assignments,
	assignmentTargets,
	formResponses,
	forms,
	goalMaps,
	kits,
	learnerMaps,
	segmentConfigs,
	studyParticipants,
} from "@/server/db/schema/app-schema";

import {
	AssignmentAccessDeniedError,
	AssignmentFormNotFoundError,
	AssignmentNotFoundError,
	AssignmentSegmentationError,
	AssignmentTargetsEmptyError,
	type ConfigPolicy,
	CreateAssignmentInput,
	DeleteAssignmentInput,
	UpdateAssignmentFormsInput,
	UpdateAssignmentSegmentationInput,
	UpdateAssignmentTargetsInput,
	validateAssignmentOffer,
	validateGroupConfigMap,
} from "./assignment-service.shared";
import { validateResearchSegmentation } from "./research-segmentation";

const checkStudyForms = Effect.fn("checkStudyForms")(function* (
	links: UpdateAssignmentFormsInput | CreateAssignmentInput | typeof assignments.$inferSelect,
	research: boolean,
	assignmentId?: string,
) {
	const db = yield* Database;
	const fields = [
		assignments.preTestFormId,
		assignments.postTestFormId,
		assignments.delayedPostTestFormId,
		assignments.questionnaireFormId,
		assignments.tamFormId,
	];
	const ids = [
		links.preTestFormId,
		links.postTestFormId,
		links.delayedPostTestFormId,
		links.questionnaireFormId,
		links.tamFormId,
	].filter((id): id is string => !!id);
	if (
		research &&
		(!links.preTestFormId || !links.postTestFormId || new Set(ids).size !== ids.length)
	) {
		return yield* new AssignmentSegmentationError({
			message:
				"Research requires separate pre-test and post-test forms and a different form for every step.",
		});
	}
	if (!ids.length) return;
	const conflicts = yield* db
		.select({ id: assignments.id })
		.from(assignments)
		.where(
			and(
				assignmentId ? ne(assignments.id, assignmentId) : undefined,
				research ? undefined : isNotNull(assignments.groupConfigIds),
				or(...fields.map((field) => inArray(field, ids))),
			),
		)
		.limit(1);
	if (conflicts.length)
		return yield* new AssignmentSegmentationError({
			message:
				"Research forms cannot be shared across assignments. Duplicate the form first.",
		});
	if (!research) return;
	const selected = yield* db
		.select({ id: forms.id, type: forms.type, audience: forms.audience })
		.from(forms)
		.where(and(inArray(forms.id, ids), isNull(forms.deletedAt)));
	if (
		selected.length !== ids.length ||
		selected.some((f) => f.audience !== "all") ||
		!selected.some((f) => f.id === links.preTestFormId && f.type === "pre_test") ||
		!selected.some((f) => f.id === links.postTestFormId && f.type === "post_test")
	) {
		return yield* new AssignmentSegmentationError({
			message:
				"Use a pre-test and a post-test, with all research forms available to both groups.",
		});
	}
	const prior = yield* db
		.select({ id: formResponses.id })
		.from(formResponses)
		.where(inArray(formResponses.formId, ids))
		.limit(1);
	if (prior.length)
		return yield* new AssignmentSegmentationError({
			message: "Use fresh research forms without previous responses.",
		});
});

const requireUnstartedStudy = Effect.fn("requireUnstartedStudy")(function* (assignmentId: string) {
	const db = yield* Database;
	const [participant] = yield* db
		.select({ id: studyParticipants.userId })
		.from(studyParticipants)
		.where(eq(studyParticipants.assignmentId, assignmentId))
		.limit(1);
	const [attempt] = yield* db
		.select({ id: learnerMaps.id })
		.from(learnerMaps)
		.where(eq(learnerMaps.assignmentId, assignmentId))
		.limit(1);
	const [response] = yield* db
		.select({ id: formResponses.id })
		.from(formResponses)
		.where(eq(formResponses.assignmentId, assignmentId))
		.limit(1);
	if (participant || attempt || response)
		return yield* new AssignmentSegmentationError({
			message:
				"Research has started. Create a new assignment to change segmentation or forms.",
		});
});

export const createAssignment = Effect.fn("createAssignment")(function* (
	userId: string,
	data: CreateAssignmentInput,
) {
	const db = yield* Database;

	const configRows = yield* db
		.select({ id: segmentConfigs.id })
		.from(segmentConfigs)
		.where(and(eq(segmentConfigs.goalMapId, data.goalMapId), isNull(segmentConfigs.deletedAt)))
		.orderBy(asc(segmentConfigs.orderIndex), asc(segmentConfigs.createdAt));
	const offeredConfigIds = configRows.map((config) => config.id);

	const configIds = Array.from(new Set(data.allowedConfigIds));
	const configPolicy: ConfigPolicy = data.configPolicy;
	const allowFullMap = data.allowFullMap;
	const groupConfigIds = readGroupConfigMap(data.groupConfigIds);

	const invalidGroupMap = validateGroupConfigMap(groupConfigIds, offeredConfigIds);
	if (invalidGroupMap) {
		return yield* new AssignmentSegmentationError({ message: invalidGroupMap });
	}

	yield* checkStudyForms(data, !!groupConfigIds);
	if (groupConfigIds) {
		const message = yield* validateResearchSegmentation(data.goalMapId, groupConfigIds);
		if (message) return yield* new AssignmentSegmentationError({ message });
	}
	// A group-mapped assignment takes its treatment from the mapping, so the
	// legacy offer is only validated when no mapping is set.
	const invalidOffer = groupConfigIds
		? null
		: validateAssignmentOffer(
				{ configIds, policy: configPolicy, allowFullMap },
				offeredConfigIds,
			);
	if (invalidOffer) {
		return yield* new AssignmentSegmentationError({ message: invalidOffer });
	}

	const kitRows = yield* db
		.select({ id: kits.id, teacherId: kits.teacherId })
		.from(kits)
		.where(and(eq(kits.goalMapId, data.goalMapId), isNull(kits.deletedAt)))
		.limit(1);
	let kit = kitRows[0];

	if (!kit) {
		const gmRows = yield* db
			.select()
			.from(goalMaps)
			.where(and(eq(goalMaps.id, data.goalMapId), isNull(goalMaps.deletedAt)))
			.limit(1);
		const gm = gmRows[0];
		if (!gm) {
			return yield* new GoalMapNotFoundError({ goalMapId: data.goalMapId });
		}

		const nodes = Array.isArray(gm.nodes)
			? gm.nodes
			: typeof gm.nodes === "string"
				? yield* safeParseJson(gm.nodes, [], Schema.Array(Schema.Any))
				: [];

		const kitNodes = nodes.filter((n) => {
			if (typeof n !== "object" || n === null) return false;
			const node = n as { type?: string };
			return node.type === "text" || node.type === "connector";
		});

		const kitId = randomString();
		yield* db.insert(kits).values({
			id: kitId,
			kitId: randomString(),
			name: gm.title,
			goalMapId: data.goalMapId,
			teacherId: gm.teacherId ?? userId,
			layout: data.layout ?? "random",
			nodes: kitNodes,
			edges: [],
			textId: gm.textId,
		});
		kit = { id: kitId, teacherId: gm.teacherId ?? userId };
	} else if (data.layout) {
		yield* db
			.update(kits)
			.set({ layout: data.layout })
			.where(and(eq(kits.id, kit.id), isNull(kits.deletedAt)));
	}

	const assignmentId = randomString();

	yield* db.insert(assignments).values({
		id: assignmentId,
		goalMapId: data.goalMapId,
		kitId: kit.id,
		title: data.title,
		description: data.description,
		readingMaterial: null,
		timeLimitMinutes: null,
		startDate: data.startDate ? new Date(data.startDate) : new Date(),
		dueAt: data.endDate ? new Date(data.endDate) : null,
		preTestFormId: data.preTestFormId,
		postTestFormId: data.postTestFormId,
		delayedPostTestFormId: data.delayedPostTestFormId,
		questionnaireFormId: data.questionnaireFormId ?? null,
		tamFormId: data.tamFormId ?? null,
		delayedPostTestDelayDays: data.delayedPostTestDelayDays,
		allowedConfigIds: groupConfigIds ? [] : configIds,
		configPolicy: groupConfigIds ? "pinned" : configPolicy,
		allowFullMap: groupConfigIds ? false : allowFullMap,
		groupConfigIds,
		createdBy: userId,
	});

	const targets: Array<{
		id: string;
		assignmentId: string;
		cohortId?: string;
		userId?: string;
	}> = [];

	for (const cohortId of data.cohortIds) {
		targets.push({
			id: randomString(),
			assignmentId,
			cohortId,
		});
	}

	for (const userId of data.userIds) {
		targets.push({
			id: randomString(),
			assignmentId,
			userId,
		});
	}

	if (targets.length > 0) {
		yield* db.insert(assignmentTargets).values(targets);
	}

	return true;
});

export const updateAssignmentTargets = Effect.fn("updateAssignmentTargets")(function* (
	userId: string,
	input: UpdateAssignmentTargetsInput,
	options: { isAdmin?: boolean } = {},
) {
	const db = yield* Database;

	const assignmentRows = yield* db
		.select({ createdBy: assignments.createdBy })
		.from(assignments)
		.where(and(eq(assignments.id, input.id), isNull(assignments.deletedAt)))
		.limit(1);

	const assignment = assignmentRows[0];
	if (!assignment) {
		return yield* new AssignmentNotFoundError({ assignmentId: input.id });
	}
	if (assignment.createdBy !== userId && !options.isAdmin) {
		return yield* new AssignmentAccessDeniedError({
			assignmentId: input.id,
			userId,
		});
	}

	if (input.cohortIds.length === 0 && input.userIds.length === 0) {
		return yield* new AssignmentTargetsEmptyError();
	}

	// Replace the target list: delete existing rows, then insert the new set.
	yield* db.delete(assignmentTargets).where(eq(assignmentTargets.assignmentId, input.id));

	const targets: Array<{
		id: string;
		assignmentId: string;
		cohortId?: string;
		userId?: string;
	}> = [];

	for (const cohortId of input.cohortIds) {
		targets.push({
			id: randomString(),
			assignmentId: input.id,
			cohortId,
		});
	}

	for (const userId of input.userIds) {
		targets.push({
			id: randomString(),
			assignmentId: input.id,
			userId,
		});
	}

	if (targets.length > 0) {
		yield* db.insert(assignmentTargets).values(targets);
	}

	return true;
});

export const updateAssignmentForms = Effect.fn("updateAssignmentForms")(function* (
	userId: string,
	input: UpdateAssignmentFormsInput,
	options: { isAdmin?: boolean } = {},
) {
	const db = yield* Database;

	const assignmentRows = yield* db
		.select({ createdBy: assignments.createdBy, groupConfigIds: assignments.groupConfigIds })
		.from(assignments)
		.where(and(eq(assignments.id, input.id), isNull(assignments.deletedAt)))
		.limit(1);

	const assignment = assignmentRows[0];
	if (!assignment) {
		return yield* new AssignmentNotFoundError({ assignmentId: input.id });
	}
	if (assignment.createdBy !== userId && !options.isAdmin) {
		return yield* new AssignmentAccessDeniedError({
			assignmentId: input.id,
			userId,
		});
	}

	if (assignment.groupConfigIds) yield* requireUnstartedStudy(input.id);
	yield* checkStudyForms(input, !!assignment.groupConfigIds, input.id);
	const formIds = [
		input.preTestFormId,
		input.postTestFormId,
		input.delayedPostTestFormId,
		input.questionnaireFormId,
		input.tamFormId,
	].filter((id): id is string => typeof id === "string" && id.length > 0);

	if (formIds.length > 0) {
		const formRows = yield* db
			.select({ id: forms.id })
			.from(forms)
			.where(and(inArray(forms.id, formIds), isNull(forms.deletedAt)));
		const found = new Set(formRows.map((f) => f.id));
		const missing = formIds.find((id) => !found.has(id));
		if (missing) {
			return yield* new AssignmentFormNotFoundError({ formId: missing });
		}
	}

	yield* db
		.update(assignments)
		.set({
			preTestFormId: input.preTestFormId ?? null,
			postTestFormId: input.postTestFormId ?? null,
			delayedPostTestFormId: input.delayedPostTestFormId ?? null,
			questionnaireFormId: input.questionnaireFormId ?? null,
			tamFormId: input.tamFormId ?? null,
			delayedPostTestDelayDays: input.delayedPostTestDelayDays ?? null,
		})
		.where(and(eq(assignments.id, input.id), isNull(assignments.deletedAt)));

	return true;
});

export const updateAssignmentSegmentation = Effect.fn("updateAssignmentSegmentation")(function* (
	userId: string,
	input: UpdateAssignmentSegmentationInput,
	options: { isAdmin?: boolean } = {},
) {
	const db = yield* Database;

	const assignmentRows = yield* db
		.select()
		.from(assignments)
		.where(and(eq(assignments.id, input.id), isNull(assignments.deletedAt)))
		.limit(1);

	const assignment = assignmentRows[0];
	if (!assignment) {
		return yield* new AssignmentNotFoundError({ assignmentId: input.id });
	}
	if (assignment.createdBy !== userId && !options.isAdmin) {
		return yield* new AssignmentAccessDeniedError({
			assignmentId: input.id,
			userId,
		});
	}

	const configRows = yield* db
		.select({ id: segmentConfigs.id })
		.from(segmentConfigs)
		.where(
			and(
				eq(segmentConfigs.goalMapId, assignment.goalMapId),
				isNull(segmentConfigs.deletedAt),
			),
		)
		.orderBy(asc(segmentConfigs.orderIndex), asc(segmentConfigs.createdAt));
	const offeredConfigIds = configRows.map((config) => config.id);

	const configIds = Array.from(new Set(input.allowedConfigIds));
	const groupConfigIds = readGroupConfigMap(input.groupConfigIds);
	if (assignment.groupConfigIds || groupConfigIds) yield* requireUnstartedStudy(input.id);

	const invalidGroupMap = validateGroupConfigMap(groupConfigIds, offeredConfigIds);
	if (invalidGroupMap) {
		return yield* new AssignmentSegmentationError({ message: invalidGroupMap });
	}

	if (groupConfigIds) {
		yield* checkStudyForms(assignment, true, input.id);
		const message = yield* validateResearchSegmentation(assignment.goalMapId, groupConfigIds);
		if (message) return yield* new AssignmentSegmentationError({ message });
	}
	const invalidOffer = groupConfigIds
		? null
		: validateAssignmentOffer(
				{ configIds, policy: input.configPolicy, allowFullMap: input.allowFullMap },
				offeredConfigIds,
			);
	if (invalidOffer) {
		return yield* new AssignmentSegmentationError({ message: invalidOffer });
	}

	yield* db
		.update(assignments)
		.set({
			allowedConfigIds: groupConfigIds ? [] : configIds,
			configPolicy: groupConfigIds ? "pinned" : input.configPolicy,
			allowFullMap: groupConfigIds ? false : input.allowFullMap,
			groupConfigIds,
		})
		.where(and(eq(assignments.id, input.id), isNull(assignments.deletedAt)));

	return true;
});

export const deleteAssignment = Effect.fn("deleteAssignment")(function* (
	userId: string,
	input: DeleteAssignmentInput,
	options: { isAdmin?: boolean } = {},
) {
	const db = yield* Database;

	const assignmentRows = yield* db
		.select({ createdBy: assignments.createdBy })
		.from(assignments)
		.where(and(eq(assignments.id, input.id), isNull(assignments.deletedAt)))
		.limit(1);

	const assignment = assignmentRows[0];
	if (!assignment) {
		return yield* new AssignmentNotFoundError({ assignmentId: input.id });
	}
	// Admins may delete any assignment (the manage page lists all of them);
	// teachers are restricted to their own.
	if (assignment.createdBy !== userId && !options.isAdmin) {
		return yield* new AssignmentAccessDeniedError({
			assignmentId: input.id,
			userId,
		});
	}

	yield* db
		.update(assignments)
		.set({ deletedAt: new Date() })
		.where(and(eq(assignments.id, input.id), isNull(assignments.deletedAt)));

	return true;
});
