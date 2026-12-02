import { Data, Schema } from "effect";

import type { SegmentModel } from "@/lib/segment-model";
import { NonEmpty } from "@/lib/validation-schemas";

export const CreateAssignmentInput = Schema.Struct({
	title: NonEmpty("Title"),
	description: Schema.optionalWith(NonEmpty("Description"), {
		nullable: true,
	}),
	goalMapId: NonEmpty("Goal map ID"),
	// Segmentation model shown to this assignment's learners. Defaults to
	// "both" so assignments created before this field existed keep showing
	// every segment defined on the goal map. New forms send configurations,
	// and the service derives this field from them.
	segmentModel: Schema.optional(Schema.Literal("paragraph", "depth-topic", "both", "none")),
	// Configurations the assignment offers. Absent from callers written before
	// configurations existed; the service then translates `segmentModel`.
	allowedConfigIds: Schema.optional(Schema.Array(NonEmpty("Configuration ID"))),
	// "pinned": a single configuration for every learner.
	// "student-choice": the learner picks one of the offered configurations.
	configPolicy: Schema.optional(Schema.Literal("pinned", "student-choice")),
	// Whether the control condition (whole Kit, no segment bar) is offered.
	allowFullMap: Schema.optional(Schema.Boolean),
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
	delayedPostTestDelayDays: Schema.optionalWith(Schema.Number, { nullable: true }),
});

export type UpdateAssignmentFormsInput = typeof UpdateAssignmentFormsInput.Type;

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

/** A configuration the assignment may offer, with its legacy model. */
export type OfferedConfig = {
	id: string;
	segmentType: "paragraph" | "depth-topic" | null;
};

/**
 * Legacy `segment_model` equivalent of the offered configurations. The learner
 * payload still filters by model until the student chooser replaces it, so this
 * picks the model that shows the chosen designs as closely as that filter can.
 */
export function legacySegmentModelForConfigs(
	configs: readonly OfferedConfig[],
	allowFullMap: boolean,
): SegmentModel {
	if (configs.length === 0) return allowFullMap ? "none" : "both";
	const types = new Set(configs.map((config) => config.segmentType));
	if (types.size === 1) {
		const only = configs[0]?.segmentType;
		if (only === "paragraph" || only === "depth-topic") return only;
	}
	return "both";
}

/**
 * Why an assignment's configuration offer is invalid, or null when it is valid.
 * Foreign ids are rejected so an assignment can only offer its own map's
 * designs; an empty offer with no Full map would leave the learner nothing.
 */
export function validateAssignmentOffer(
	offer: { configIds: readonly string[]; policy: ConfigPolicy; allowFullMap: boolean },
	offered: readonly OfferedConfig[],
): string | null {
	const foreign = offer.configIds.find((id) => !offered.some((config) => config.id === id));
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
 * Translate a legacy segmentation model into an offer, for assignments created
 * by callers that predate configurations. Mirrors the migration's backfill:
 * a model becomes its configuration pinned, `none` becomes Full only, and
 * `both` becomes every configuration offered to the student.
 */
export function offerFromLegacyModel(
	model: SegmentModel,
	configs: readonly OfferedConfig[],
): { configIds: string[]; policy: ConfigPolicy; allowFullMap: boolean } {
	if (model === "none") {
		return { configIds: [], policy: "pinned", allowFullMap: true };
	}
	if (model === "both") {
		return {
			configIds: configs.map((config) => config.id),
			policy: "student-choice",
			allowFullMap: configs.length === 0,
		};
	}
	const configIds = configs
		.filter((config) => config.segmentType === model)
		.map((config) => config.id);
	return { configIds, policy: "pinned", allowFullMap: configIds.length === 0 };
}
