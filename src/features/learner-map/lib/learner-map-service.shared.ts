import { and, eq, inArray, isNull, or } from "drizzle-orm";
import { Data, Effect, Schema } from "effect";

import { PerLinkDiagnosisSchema } from "@/features/analyzer/lib/analytics-service.shared";
import { GoalMapNotFoundError } from "@/lib/errors";
import { groupConfigForStudyGroup } from "@/lib/study-group-config";
import { NonEmpty } from "@/lib/validation-schemas";
import { Database } from "@/server/db/client";
import { assignments, assignmentTargets, studyParticipants } from "@/server/db/schema/app-schema";
import { cohortMembers, user } from "@/server/db/schema/auth-schema";

export { PerLinkDiagnosisSchema };
export { GoalMapNotFoundError };

export class AssignmentNotFoundError extends Data.TaggedError("AssignmentNotFoundError")<{
	readonly assignmentId: string;
}> {}

export class LearnerMapNotFoundError extends Data.TaggedError("LearnerMapNotFoundError")<{
	readonly assignmentId: string;
	readonly userId: string;
}> {}

export class LearnerMapAlreadySubmittedError extends Data.TaggedError(
	"LearnerMapAlreadySubmittedError",
)<{
	readonly learnerMapId: string;
}> {}

export class AccessDeniedError extends Data.TaggedError("AccessDeniedError")<{
	readonly assignmentId: string;
}> {}

export class NoPreviousAttemptError extends Data.TaggedError("NoPreviousAttemptError")<{
	readonly assignmentId: string;
}> {}

export class PreviousAttemptNotSubmittedError extends Data.TaggedError(
	"PreviousAttemptNotSubmittedError",
)<{
	readonly learnerMapId: string;
}> {}

export const GetAssignmentForStudentInput = Schema.Struct({
	assignmentId: NonEmpty("Assignment ID"),
});

export type GetAssignmentForStudentInput = typeof GetAssignmentForStudentInput.Type;

export const ChooseSegmentConfigInput = Schema.Struct({
	assignmentId: NonEmpty("Assignment ID"),
	// null asks for the Full Kit-Build, which has no segment bar.
	configId: Schema.optionalWith(NonEmpty("Segment configuration"), { nullable: true }),
});

export type ChooseSegmentConfigInput = typeof ChooseSegmentConfigInput.Type;

export const SaveLearnerMapInput = Schema.Struct({
	assignmentId: NonEmpty("Assignment ID"),
	nodes: Schema.optionalWith(Schema.String, { nullable: true }),
	edges: Schema.optionalWith(Schema.String, { nullable: true }),
	controlText: Schema.optionalWith(Schema.String, { nullable: true }),
});

export type SaveLearnerMapInput = typeof SaveLearnerMapInput.Type;

export const SubmitLearnerMapInput = Schema.Struct({
	assignmentId: NonEmpty("Assignment ID"),
});

export type SubmitLearnerMapInput = typeof SubmitLearnerMapInput.Type;

export const GetDiagnosisInput = Schema.Struct({
	assignmentId: NonEmpty("Assignment ID"),
});

export type GetDiagnosisInput = typeof GetDiagnosisInput.Type;

export const StartNewAttemptInput = Schema.Struct({
	assignmentId: NonEmpty("Assignment ID"),
	// Omitted = the next attempt starts at the chooser. null = start on Full
	// Kit-Build; a configuration id = start on that design.
	configId: Schema.optional(Schema.Union(Schema.Null, NonEmpty("Configuration ID"))),
});

export type StartNewAttemptInput = typeof StartNewAttemptInput.Type;

export const GetPeerStatsInput = Schema.Struct({
	assignmentId: NonEmpty("Assignment ID"),
});

export type GetPeerStatsInput = typeof GetPeerStatsInput.Type;

export const SubmitControlTextInput = Schema.Struct({
	assignmentId: NonEmpty("Assignment ID"),
	text: NonEmpty("Text"),
});

export type SubmitControlTextInput = typeof SubmitControlTextInput.Type;

export const RecordSegmentActivityInput = Schema.Struct({
	assignmentId: NonEmpty("Assignment ID"),
	segmentId: NonEmpty("Segment ID"),
	// Time the learner spent on the segment since the previous switch. The
	// service clamps it, so an idle tab cannot inflate per-segment time.
	durationMs: Schema.Number,
});

export type RecordSegmentActivityInput = typeof RecordSegmentActivityInput.Type;

export class SegmentNotFoundError extends Data.TaggedError("SegmentNotFoundError")<{
	readonly segmentId: string;
}> {}

export type ExperimentCondition = "summarizing" | "concept_map";

export type ConfigSelection = "full" | "pinned" | "chosen";

/** Key for Full Kit-Build in the completed-treatment counts. */
export const FULL_TREATMENT_KEY = "full";

export type TreatmentChoice = {
	segmentConfigId: string | null;
	configSelection: ConfigSelection | null;
};

function treatmentKey(treatment: TreatmentChoice): string | null {
	return treatment.configSelection === "full" ? FULL_TREATMENT_KEY : treatment.segmentConfigId;
}

/**
 * Count one submitted attempt for its treatment. Configurations are keyed by
 * configuration id, Full by FULL_TREATMENT_KEY; an attempt without a recorded
 * treatment leaves the counts unchanged.
 */
export function recordCompletedAttempt(
	counts: Readonly<Record<string, number>>,
	treatment: TreatmentChoice,
): Record<string, number> {
	const key = treatmentKey(treatment);
	if (!key) return { ...counts };
	return { ...counts, [key]: (counts[key] ?? 0) + 1 };
}

/** Record the diagnosis score of the submitted treatment (latest wins). */
export function recordCompletedScore(
	scores: Readonly<Record<string, number>>,
	treatment: TreatmentChoice,
	score: number | null,
): Record<string, number> {
	const key = treatmentKey(treatment);
	if (!key || score === null || !Number.isFinite(score)) return { ...scores };
	return { ...scores, [key]: score };
}

/** Normalize the stored JSON so malformed or legacy values read as empty. */
export function readCompletedTreatmentCounts(value: unknown): Record<string, number> {
	if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
	const counts: Record<string, number> = {};
	for (const [key, count] of Object.entries(value)) {
		if (typeof count === "number" && Number.isFinite(count) && count > 0) {
			counts[key] = Math.floor(count);
		}
	}
	return counts;
}

/** Normalize stored scores to finite non-negative ratios (0-1). */
export function readCompletedTreatmentScores(value: unknown): Record<string, number> {
	if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
	const scores: Record<string, number> = {};
	for (const [key, score] of Object.entries(value)) {
		if (typeof score === "number" && Number.isFinite(score) && score >= 0) {
			scores[key] = score;
		}
	}
	return scores;
}

/** What an assignment offers a learner, independent of stored state. */
export type SegmentationOffer = {
	allowedConfigIds: readonly string[];
	configPolicy: "pinned" | "student-choice";
	allowFullMap: boolean;
};

export type SegmentationResolution =
	| { status: "pre-test-required"; selection: null; configId: null }
	| { status: "choice-required"; selection: null; configId: null }
	| { status: "ready"; selection: ConfigSelection; configId: string | null };

/**
 * What the learner may actually choose. A pinned assignment is still a real
 * choice for the student: the pinned design leads the list and every other
 * live configuration of the map follows. An assignment that names no
 * configuration offers the whole map when the map has several. An explicit
 * student-choice offer keeps exactly the configurations the teacher picked.
 */
export function effectiveSegmentationOffer(
	offer: SegmentationOffer,
	mapConfigIds: readonly string[],
): SegmentationOffer {
	const pinned = offer.configPolicy === "pinned";
	const offerWholeMap =
		mapConfigIds.length >= 2 && (pinned || offer.allowedConfigIds.length === 0);

	let configIds = offer.allowedConfigIds;
	if (offerWholeMap) {
		const preferred = offer.allowedConfigIds.filter((id) => mapConfigIds.includes(id));
		configIds = [...preferred, ...mapConfigIds.filter((id) => !preferred.includes(id))];
	}

	const changed =
		configIds.length !== offer.allowedConfigIds.length ||
		configIds.some((id, index) => id !== offer.allowedConfigIds[index]);
	const optionCount = configIds.length + (offer.allowFullMap ? 1 : 0);

	if (!changed && (!pinned || optionCount < 2)) return offer;

	return {
		allowedConfigIds: configIds,
		configPolicy: pinned && optionCount >= 2 ? "student-choice" : offer.configPolicy,
		allowFullMap: offer.allowFullMap,
	};
}

/**
 * Decide what a learner's attempt works through. The stored choice wins while
 * its configuration still exists, so a reload cannot drift. A single option
 * resolves without asking (there is nothing to choose); any real choice is
 * asked once after the pre-test.
 */
export function resolveLearnerSegmentation(input: {
	offer: SegmentationOffer;
	/** Configurations of the map that still exist, among those offered. */
	offeredConfigIds: readonly string[];
	stored: { selection: ConfigSelection | null; configId: string | null };
	preTestRequired: boolean;
	/** Configuration mapped to the learner's study group, when the assignment maps groups. */
	groupConfigId?: string | null;
}): SegmentationResolution {
	if (input.preTestRequired) {
		return { status: "pre-test-required", selection: null, configId: null };
	}

	// A group-mapped assignment decides the treatment; the learner does not
	// choose and a stored choice cannot drift away from the group's design.
	if (input.groupConfigId && input.offeredConfigIds.includes(input.groupConfigId)) {
		return { status: "ready", selection: "pinned", configId: input.groupConfigId };
	}

	const allowed = input.offer.allowedConfigIds.filter((id) =>
		input.offeredConfigIds.includes(id),
	);
	const storedConfigValid =
		input.stored.configId !== null && allowed.includes(input.stored.configId);

	if (input.stored.selection === "full" && input.offer.allowFullMap) {
		return { status: "ready", selection: "full", configId: null };
	}
	if (input.stored.selection && storedConfigValid) {
		return {
			status: "ready",
			selection: input.stored.selection,
			configId: input.stored.configId,
		};
	}
	// A stored choice whose design disappeared falls through to a fresh offer
	// instead of sending the learner to a configuration they cannot open.

	const optionCount = allowed.length + (input.offer.allowFullMap ? 1 : 0);
	if (optionCount === 0) {
		// Malformed offer: Full is the only treatment that can open the canvas.
		return { status: "ready", selection: "full", configId: null };
	}
	if (optionCount === 1) {
		if (allowed.length === 1) {
			return {
				status: "ready",
				selection: input.offer.configPolicy === "pinned" ? "pinned" : "chosen",
				configId: allowed[0] ?? null,
			};
		}
		return { status: "ready", selection: "full", configId: null };
	}
	return { status: "choice-required", selection: null, configId: null };
}

export class SegmentChoiceError extends Data.TaggedError("SegmentChoiceError")<{
	readonly message: string;
	readonly code: string;
}> {}

export function mapStudyGroupToCondition(
	studyGroup: "experiment" | "control" | null,
	groupConfigIds?: unknown,
): ExperimentCondition | null {
	// A group mapped to a segmentation configuration builds the concept map,
	// including the control group. Without a mapping the legacy experiment
	// builds the map and control writes a summary.
	if (groupConfigForStudyGroup(groupConfigIds, studyGroup)) return "concept_map";
	if (studyGroup === "experiment") return "concept_map";
	if (studyGroup === "control") return "summarizing";
	return null;
}

/**
 * Whether a save request fits the learner's condition. Map fields belong to
 * the experiment (concept map) condition and controlText to the control
 * (summarizing) condition. Unassigned and mixed saves are refused so a save
 * cannot create a draft or mix treatments in one attempt.
 */
export function saveContentMatchesCondition(
	condition: ExperimentCondition | null,
	data: {
		nodes?: string | null;
		edges?: string | null;
		controlText?: string | null;
	},
): boolean {
	if (!condition) return false;
	const hasMap = data.nodes !== undefined || data.edges !== undefined;
	const hasSummary = data.controlText !== undefined;
	if (hasMap && hasSummary) return false;
	if (hasMap) return condition === "concept_map";
	if (hasSummary) return condition === "summarizing";
	return true;
}

export const getAssignmentMembership = Effect.fn("getAssignmentMembership")(function* (
	userId: string,
	assignmentId: string,
) {
	const db = yield* Database;

	const userCohorts = yield* db
		.select({ cohortId: cohortMembers.cohortId })
		.from(cohortMembers)
		.where(and(eq(cohortMembers.userId, userId), isNull(cohortMembers.deletedAt)));

	const cohortIds = userCohorts.map((c) => c.cohortId);

	const membershipRows = yield* db
		.select({ id: assignments.id, groupConfigIds: assignments.groupConfigIds })
		.from(assignments)
		.leftJoin(
			assignmentTargets,
			and(
				eq(assignmentTargets.assignmentId, assignments.id),
				isNull(assignmentTargets.deletedAt),
			),
		)
		.where(
			and(
				eq(assignments.id, assignmentId),
				isNull(assignments.deletedAt),
				or(
					eq(assignmentTargets.userId, userId),
					cohortIds.length > 0
						? inArray(assignmentTargets.cohortId, cohortIds)
						: eq(assignmentTargets.userId, ""),
				),
			),
		)
		.limit(1);

	const userRows = yield* db
		.select({ studyGroup: user.studyGroup, participant: studyParticipants })
		.from(user)
		.leftJoin(
			studyParticipants,
			and(
				eq(studyParticipants.userId, user.id),
				eq(studyParticipants.assignmentId, assignmentId),
			),
		)
		.where(and(eq(user.id, userId), isNull(user.deletedAt)))
		.limit(1);

	const participant = userRows[0]?.participant;
	const studyGroup = participant?.studyGroup ?? userRows[0]?.studyGroup ?? null;
	const groupConfigIds = membershipRows[0]?.groupConfigIds ?? null;

	return {
		hasAccess: membershipRows.length > 0,
		participant,
		condition: mapStudyGroupToCondition(studyGroup, groupConfigIds),
		studyGroup,
	};
});

export const requireAssignmentMembership = Effect.fn("requireAssignmentMembership")(function* (
	userId: string,
	assignmentId: string,
) {
	const membership = yield* getAssignmentMembership(userId, assignmentId);
	if (!membership.hasAccess) {
		return yield* new AccessDeniedError({ assignmentId });
	}

	return membership;
});

export const requireAssignmentCondition = Effect.fn("requireAssignmentCondition")(function* (
	userId: string,
	assignmentId: string,
	expectedCondition: ExperimentCondition,
) {
	const membership = yield* requireAssignmentMembership(userId, assignmentId);
	if (membership.condition !== expectedCondition) {
		return yield* new AccessDeniedError({ assignmentId });
	}

	return membership;
});
