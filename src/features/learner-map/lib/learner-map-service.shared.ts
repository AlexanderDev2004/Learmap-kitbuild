import { and, eq, inArray, isNull, or } from "drizzle-orm";
import { Data, Effect, Schema } from "effect";

import { PerLinkDiagnosisSchema } from "@/features/analyzer/lib/analytics-service.shared";
import { GoalMapNotFoundError } from "@/lib/errors";
import { NonEmpty } from "@/lib/validation-schemas";
import { Database } from "@/server/db/client";
import { assignments, assignmentTargets } from "@/server/db/schema/app-schema";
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
 * Decide what a learner's attempt works through. The stored choice wins while
 * its configuration still exists, so a reload cannot drift. A pinned
 * assignment resolves without asking; a single-option assignment is the same
 * (there is nothing to choose); a real choice is asked once.
 */
export function resolveLearnerSegmentation(input: {
	offer: SegmentationOffer;
	/** Configurations of the map that still exist, among those offered. */
	offeredConfigIds: readonly string[];
	stored: { selection: ConfigSelection | null; configId: string | null };
	preTestRequired: boolean;
}): SegmentationResolution {
	if (input.preTestRequired) {
		return { status: "pre-test-required", selection: null, configId: null };
	}

	const allowed = input.offer.allowedConfigIds.filter((id) =>
		input.offeredConfigIds.includes(id),
	);

	// A pinned assignment is fixed by the teacher: whatever an attempt stored
	// earlier, it works through the pinned design (or Full when none is offered).
	if (input.offer.configPolicy === "pinned") {
		return allowed.length > 0
			? { status: "ready", selection: "pinned", configId: allowed[0] ?? null }
			: { status: "ready", selection: "full", configId: null };
	}

	const storedConfigValid =
		input.stored.configId !== null && allowed.includes(input.stored.configId);

	if (input.stored.selection === "full") {
		return { status: "ready", selection: "full", configId: null };
	}
	if (input.stored.selection === "chosen" && storedConfigValid) {
		return {
			status: "ready",
			selection: "chosen",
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
			return { status: "ready", selection: "chosen", configId: allowed[0] ?? null };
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
): ExperimentCondition {
	return studyGroup === "experiment" ? "concept_map" : "summarizing";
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
		.select({ id: assignments.id })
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
		.select({ studyGroup: user.studyGroup })
		.from(user)
		.where(and(eq(user.id, userId), isNull(user.deletedAt)))
		.limit(1);

	return {
		hasAccess: membershipRows.length > 0,
		condition: mapStudyGroupToCondition(userRows[0]?.studyGroup ?? null),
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
