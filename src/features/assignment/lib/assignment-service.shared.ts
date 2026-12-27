import { Data, Schema } from "effect";

import { GroupConfigMapSchema, type GroupConfigMap } from "@/lib/study-group-config";
import { NonEmpty } from "@/lib/validation-schemas";

export const CreateAssignmentInput = Schema.Struct({
	title: NonEmpty("Title"),
	description: Schema.optionalWith(NonEmpty("Description"), {
		nullable: true,
	}),
	goalMapId: NonEmpty("Goal map ID"),
	// Configurations the assignment offers. Ids must belong to goalMapId.
	allowedConfigIds: Schema.Array(NonEmpty("Configuration ID")),
	// "pinned": a single configuration for every learner.
	// "student-choice": the learner picks one of the offered configurations.
	configPolicy: Schema.Literal("pinned", "student-choice"),
	// Whether the control condition (whole Kit, no segment bar) is offered.
	allowFullMap: Schema.Boolean,
	// Optional per-study-group mapping: both groups build the map through the
	// configuration mapped to them, ignoring the offer above.
	groupConfigIds: Schema.optionalWith(GroupConfigMapSchema, { nullable: true }),
	layout: Schema.optionalWith(Schema.Literal("preset", "random"), {
		default: () => "random" as const,
	}),
	startDate: Schema.optionalWith(Schema.Number, { nullable: true }),
	endDate: Schema.optionalWith(Schema.Number, { nullable: true }),
	cohortIds: Schema.Array(NonEmpty("Cohort ID")),
	userIds: Schema.Array(NonEmpty("User ID")),
	preTestFormId: Schema.String,
	postTestFormId: Schema.optionalWith(Schema.String, { nullable: true }),
	delayedPostTestFormId: Schema.optionalWith(Schema.String, { nullable: true }),
	questionnaireFormId: Schema.optionalWith(Schema.String, { nullable: true }),
	tamFormId: Schema.optionalWith(Schema.String, { nullable: true }),
	delayedPostTestDelayDays: Schema.optionalWith(Schema.Number, {
		nullable: true,
	}),
});

export type CreateAssignmentInput = typeof CreateAssignmentInput.Type;

export const DeleteAssignmentInput = Schema.Struct({
	id: NonEmpty("Assignment ID"),
});

export type DeleteAssignmentInput = typeof DeleteAssignmentInput.Type;

export const UpdateAssignmentTargetsInput = Schema.Struct({
	id: NonEmpty("Assignment ID"),
	cohortIds: Schema.Array(Schema.String),
	userIds: Schema.Array(Schema.String),
});

export type UpdateAssignmentTargetsInput = typeof UpdateAssignmentTargetsInput.Type;

export const UpdateAssignmentFormsInput = Schema.Struct({
	id: NonEmpty("Assignment ID"),
	preTestFormId: Schema.optionalWith(Schema.String, { nullable: true }),
	postTestFormId: Schema.optionalWith(Schema.String, { nullable: true }),
	delayedPostTestFormId: Schema.optionalWith(Schema.String, { nullable: true }),
	questionnaireFormId: Schema.optionalWith(Schema.String, { nullable: true }),
	tamFormId: Schema.optionalWith(Schema.String, { nullable: true }),
	delayedPostTestDelayDays: Schema.optionalWith(Schema.Number, { nullable: true }),
});

export type UpdateAssignmentFormsInput = typeof UpdateAssignmentFormsInput.Type;

export const UpdateAssignmentSegmentationInput = Schema.Struct({
	id: NonEmpty("Assignment ID"),
	allowedConfigIds: Schema.Array(NonEmpty("Configuration ID")),
	configPolicy: Schema.Literal("pinned", "student-choice"),
	allowFullMap: Schema.Boolean,
	groupConfigIds: Schema.optionalWith(GroupConfigMapSchema, { nullable: true }),
});

export type UpdateAssignmentSegmentationInput = typeof UpdateAssignmentSegmentationInput.Type;

export class AssignmentNotFoundError extends Data.TaggedError("AssignmentNotFoundError")<{
	readonly assignmentId: string;
}> {}

export class AssignmentAccessDeniedError extends Data.TaggedError("AssignmentAccessDeniedError")<{
	readonly assignmentId: string;
	readonly userId: string;
}> {}

export class KitNotFoundError extends Data.TaggedError("KitNotFoundError")<{
	readonly goalMapId: string;
}> {}

export class AssignmentTargetsEmptyError extends Data.TaggedError(
	"AssignmentTargetsEmptyError",
)<{}> {}

export class AssignmentFormNotFoundError extends Data.TaggedError("AssignmentFormNotFoundError")<{
	readonly formId: string;
}> {}

/** The assignment's configuration offer is impossible or refers to another map. */
export class AssignmentSegmentationError extends Data.TaggedError("AssignmentSegmentationError")<{
	readonly message: string;
}> {}

export type ConfigPolicy = "pinned" | "student-choice";

/**
 * Why an assignment's configuration offer is invalid, or null when it is valid.
 * Foreign ids are rejected so an assignment can only offer its own map's
 * designs; an empty offer with no Full map would leave the learner nothing.
 */
export function validateAssignmentOffer(
	offer: { configIds: readonly string[]; policy: ConfigPolicy; allowFullMap: boolean },
	offeredConfigIds: readonly string[],
): string | null {
	const foreign = offer.configIds.find((id) => !offeredConfigIds.includes(id));
	if (foreign) return `Configuration ${foreign} does not belong to this Goal Map`;
	if (offer.configIds.length === 0 && !offer.allowFullMap) {
		return "Offer at least one configuration or the Full map";
	}
	if (offer.policy === "pinned" && offer.configIds.length > 1) {
		return "A pinned assignment offers exactly one configuration";
	}
	return null;
}

/**
 * Why a study-group configuration map is invalid, or null when it is valid or
 * absent. A map must name both groups, use this map's configurations, and give
 * each group a different design; otherwise the experiment would compare a
 * design with itself or point at another map.
 */
export function validateGroupConfigMap(
	groupConfigIds: GroupConfigMap | null,
	offeredConfigIds: readonly string[],
): string | null {
	if (!groupConfigIds) return null;
	const experiment = groupConfigIds.experiment ?? "";
	const control = groupConfigIds.control ?? "";
	if (!experiment || !control) {
		return "Map both study groups to a configuration, or leave both unset";
	}
	const foreign = [experiment, control].find((id) => !offeredConfigIds.includes(id));
	if (foreign) return `Configuration ${foreign} does not belong to this Goal Map`;
	if (experiment === control) {
		return "Experiment and control must use different configurations";
	}
	return null;
}
