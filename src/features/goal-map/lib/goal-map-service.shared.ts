import { Data, Schema } from "effect";

import { GoalMapNotFoundError } from "@/lib/errors";
import { NonEmpty } from "@/lib/validation-schemas";

export const SaveGoalMapOutput = Schema.Struct({
	errors: Schema.Array(Schema.String),
	warnings: Schema.Array(Schema.String),
	propositions: Schema.Array(Schema.String),
	published: Schema.Boolean,
});

export type SaveGoalMapOutput = typeof SaveGoalMapOutput.Type;

export const NEW_GOAL_MAP_ID = "new";

export const PositionSchema = Schema.Struct({
	x: Schema.Number,
	y: Schema.Number,
});

/** One vertex of a pen-drawn frame, as a percentage of the frame box. */
export const FramePointSchema = Schema.Struct({
	x: Schema.Number,
	y: Schema.Number,
});

export const NodeDataSchema = Schema.Struct({
	label: Schema.optionalWith(Schema.String, { nullable: true }),
	propositionType: Schema.optionalWith(Schema.String, { nullable: true }),
	description: Schema.optionalWith(Schema.String, { nullable: true }),
	color: Schema.optionalWith(Schema.String, { nullable: true }),
	examples: Schema.optionalWith(Schema.Array(Schema.String), {
		nullable: true,
	}),
	// Free-form (pen) frame outline; absent on rectangular frames.
	points: Schema.optionalWith(Schema.Array(FramePointSchema), { nullable: true }),
});

export const EdgeDataSchema = Schema.Struct({
	label: Schema.optionalWith(Schema.String, { nullable: true }),
	relationshipType: Schema.optionalWith(Schema.String, { nullable: true }),
});

export const NodeSchema = Schema.Struct({
	id: Schema.String,
	type: Schema.optionalWith(Schema.String, { nullable: true }),
	position: PositionSchema,
	data: NodeDataSchema,
	width: Schema.optionalWith(Schema.Number, { nullable: true }),
	height: Schema.optionalWith(Schema.Number, { nullable: true }),
	// Blueprint-style groups: container size and membership.
	style: Schema.optionalWith(Schema.Any, { nullable: true }),
	parentId: Schema.optionalWith(Schema.String, { nullable: true }),
	deletable: Schema.optionalWith(Schema.Boolean, { nullable: true }),
});

export const EdgeSchema = Schema.Struct({
	id: Schema.String,
	source: Schema.String,
	target: Schema.String,
	type: Schema.optionalWith(Schema.String, { nullable: true }),
	label: Schema.optionalWith(Schema.String, { nullable: true }),
	data: Schema.optionalWith(EdgeDataSchema, { nullable: true }),
});

export class GoalMapValidationError extends Data.TaggedError("GoalMapValidationError")<{
	errors: string[];
	warnings: string[];
}> {}

export { GoalMapNotFoundError };

export class GoalMapAccessDeniedError extends Data.TaggedError("GoalMapAccessDeniedError")<{
	readonly goalMapId: string;
	readonly userId: string;
}> {}

export const GetGoalMapInput = Schema.Struct({
	goalMapId: NonEmpty("Goal map ID"),
});

export type GetGoalMapInput = typeof GetGoalMapInput.Type;

export const SaveGoalMapInput = Schema.Struct({
	goalMapId: NonEmpty("Goal map ID"),
	title: NonEmpty("Title"),
	description: Schema.optionalWith(NonEmpty("Description"), {
		nullable: true,
	}),
	nodes: Schema.Array(NodeSchema),
	edges: Schema.Array(EdgeSchema),
	topicId: Schema.optionalWith(NonEmpty("Topic ID"), { nullable: true }),
	materialText: Schema.optionalWith(Schema.String, { nullable: true }),
	materialImages: Schema.optionalWith(Schema.Array(Schema.Any), {
		nullable: true,
	}),
	publish: Schema.optionalWith(Schema.Boolean, { default: () => false }),
	// Save As: when this save creates a new map, copy the configurations and
	// segments of this source map into it. Ignored on updates.
	copySegmentsFrom: Schema.optionalWith(NonEmpty("Source goal map ID"), { nullable: true }),
});

export type SaveGoalMapInput = typeof SaveGoalMapInput.Type;

export type GoalMap = {
	id: string;
	title: string;
	description: string | null;
	teacherId: string;
	topicId: string | null;
	kitId?: string | null;
	nodes: readonly Schema.Schema.Type<typeof NodeSchema>[];
	edges: readonly Schema.Schema.Type<typeof EdgeSchema>[];
	createdAt: number | undefined;
	updatedAt: number | undefined;
};

export const ListGoalMapsByTopicInput = Schema.Struct({
	topicId: Schema.optionalWith(NonEmpty("Topic ID"), { nullable: true }),
});

export type ListGoalMapsByTopicInput = typeof ListGoalMapsByTopicInput.Type;

export const MaterialImageSchema = Schema.Struct({
	id: Schema.String,
	url: Schema.String,
	name: Schema.String,
	size: Schema.Number,
	type: Schema.String,
	uploadedAt: Schema.Number,
});

export type MaterialImage = typeof MaterialImageSchema.Type;

export const DeleteGoalMapInput = Schema.Struct({
	goalMapId: NonEmpty("Goal map ID"),
});

export type DeleteGoalMapInput = typeof DeleteGoalMapInput.Type;

export const UpdateMaterialInput = Schema.Struct({
	goalMapId: NonEmpty("Goal map ID"),
	materialText: Schema.optionalWith(Schema.String, { nullable: true }),
	materialImages: Schema.optionalWith(Schema.Array(Schema.Any), { nullable: true }),
});

export type UpdateMaterialInput = typeof UpdateMaterialInput.Type;
