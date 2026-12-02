import { and, asc, eq, isNull, or } from "drizzle-orm";
import { Data, Effect, Schema } from "effect";

import { computeDepthSegments } from "@/features/goal-map/lib/segmentation";
import { GoalMapNotFoundError } from "@/lib/errors";
import { NonEmpty } from "@/lib/validation-schemas";
import { Database } from "@/server/db/client";
import { goalMaps, mapSegments, segmentConfigs } from "@/server/db/schema/app-schema";

export const ListSegmentsInput = Schema.Struct({
	goalMapId: NonEmpty("Goal map ID"),
});
export type ListSegmentsInput = typeof ListSegmentsInput.Type;

// Persisted frame box chosen by dragging/resizing the segment frame in the
// goal-map editor. Null/undefined = auto-fit the box to its member nodes.
export const FrameBoundsInput = Schema.Struct({
	x: Schema.Number,
	y: Schema.Number,
	w: Schema.Number,
	h: Schema.Number,
});
export type FrameBoundsInput = typeof FrameBoundsInput.Type;

export const SaveSegmentInput = Schema.Struct({
	goalMapId: NonEmpty("Goal map ID"),
	id: Schema.optional(Schema.String),
	name: NonEmpty("Segment name"),
	type: Schema.Union(Schema.Literal("paragraph"), Schema.Literal("depth-topic")),
	orderIndex: Schema.Int,
	// Segmentation configuration the segment belongs to. Omitted on updates keeps
	// the current configuration; omitted on inserts falls back to the legacy
	// model's configuration.
	configId: Schema.optional(NonEmpty("Segment configuration")),
	// Optional group color as a hex string (e.g. "#2563eb").
	color: Schema.optional(Schema.Union(Schema.Null, NonEmpty("Segment color"))),
	nodeIds: Schema.Array(Schema.String),
	frameBounds: Schema.optional(Schema.Union(Schema.Null, FrameBoundsInput)),
});
export type SaveSegmentInput = typeof SaveSegmentInput.Type;

export class SegmentConfigNotFoundError extends Data.TaggedError("SegmentConfigNotFoundError")<{
	configId: string;
}> {}

export const DeleteSegmentInput = Schema.Struct({
	id: NonEmpty("Segment ID"),
});
export type DeleteSegmentInput = typeof DeleteSegmentInput.Type;

export const AutoSegmentInput = Schema.Struct({
	goalMapId: NonEmpty("Goal map ID"),
});
export type AutoSegmentInput = typeof AutoSegmentInput.Type;

export type MapSegmentOutput = {
	id: string;
	goalMapId: string;
	configId: string | null;
	name: string;
	type: "paragraph" | "depth-topic";
	orderIndex: number;
	color: string | null;
	nodeIds: string[];
	frameBounds: FrameBoundsInput | null;
};

export type SegmentConfigOutput = {
	id: string;
	goalMapId: string;
	name: string;
	orderIndex: number;
};

/**
 * Names used when the two legacy segmentation models are promoted to real
 * configurations, both by the data backfill and by the adoption below.
 */
export const LEGACY_CONFIG_NAMES = {
	paragraph: "Segmentasi Paragraf",
	"depth-topic": "Segmentasi Kedalaman",
} as const;

/** First configuration of a map that has no segments yet. */
export const DEFAULT_CONFIG_NAME = "Segmentasi 1";

/** Find or create a configuration by name; safe to run repeatedly. */
const ensureSegmentConfig = (goalMapId: string, name: string, orderIndex: number) =>
	Effect.gen(function* () {
		const db = yield* Database;
		const existing = yield* db
			.select()
			.from(segmentConfigs)
			.where(
				and(
					eq(segmentConfigs.goalMapId, goalMapId),
					eq(segmentConfigs.name, name),
					isNull(segmentConfigs.deletedAt),
				),
			)
			.limit(1);
		if (existing[0]) return existing[0];

		const [created] = yield* db
			.insert(segmentConfigs)
			.values({ id: crypto.randomUUID(), goalMapId, name, orderIndex })
			.returning();
		return created;
	});

/**
 * Configurations of a Goal Map, ordered. Segments made before configurations
 * existed (legacy seeds, or a database restored without the backfill) are
 * adopted into their model's configuration first, so the dialog always shows a
 * complete picture.
 */
export const listSegmentConfigs = Effect.fn("listSegmentConfigs")(function* (
	input: ListSegmentsInput,
) {
	const db = yield* Database;

	const orphanTypes = yield* db
		.select({ type: mapSegments.type })
		.from(mapSegments)
		.where(
			and(
				eq(mapSegments.goalMapId, input.goalMapId),
				isNull(mapSegments.configId),
				isNull(mapSegments.deletedAt),
			),
		)
		.groupBy(mapSegments.type);

	for (const orphan of orphanTypes) {
		const config = yield* ensureSegmentConfig(
			input.goalMapId,
			LEGACY_CONFIG_NAMES[orphan.type],
			orphan.type === "depth-topic" ? 1 : 0,
		);
		yield* db
			.update(mapSegments)
			.set({ configId: config.id })
			.where(
				and(
					eq(mapSegments.goalMapId, input.goalMapId),
					isNull(mapSegments.configId),
					eq(mapSegments.type, orphan.type),
				),
			);
	}

	let configs = yield* db
		.select()
		.from(segmentConfigs)
		.where(and(eq(segmentConfigs.goalMapId, input.goalMapId), isNull(segmentConfigs.deletedAt)))
		.orderBy(asc(segmentConfigs.orderIndex), asc(segmentConfigs.createdAt));

	if (configs.length === 0) {
		const created = yield* ensureSegmentConfig(input.goalMapId, DEFAULT_CONFIG_NAME, 0);
		configs = [created];
	}

	return configs.map(
		(row): SegmentConfigOutput => ({
			id: row.id,
			goalMapId: row.goalMapId,
			name: row.name,
			orderIndex: row.orderIndex,
		}),
	);
});

/** Default group colors used when none is chosen (auto depth-topic levels). */
export const SEGMENT_COLOR_PALETTE = [
	"#2563eb",
	"#16a34a",
	"#d97706",
	"#9333ea",
	"#dc2626",
	"#0891b2",
	"#65a30d",
	"#db2777",
] as const;

export const listSegments = Effect.fn("listSegments")(function* (input: ListSegmentsInput) {
	const db = yield* Database;
	const rows = yield* db
		.select()
		.from(mapSegments)
		.where(and(eq(mapSegments.goalMapId, input.goalMapId), isNull(mapSegments.deletedAt)))
		.orderBy(asc(mapSegments.orderIndex), asc(mapSegments.createdAt));

	return rows.map((row) => ({
		id: row.id,
		goalMapId: row.goalMapId,
		configId: row.configId,
		name: row.name,
		type: row.type as "paragraph" | "depth-topic",
		orderIndex: row.orderIndex,
		color: row.color,
		nodeIds: Array.isArray(row.nodeIds) ? row.nodeIds : [],
		frameBounds:
			row.frameBounds &&
			typeof row.frameBounds === "object" &&
			!Array.isArray(row.frameBounds)
				? (row.frameBounds as FrameBoundsInput)
				: null,
	}));
});

export const saveSegment = Effect.fn("saveSegment")(function* (input: SaveSegmentInput) {
	const db = yield* Database;

	const gmRows = yield* db
		.select({ id: goalMaps.id })
		.from(goalMaps)
		.where(and(eq(goalMaps.id, input.goalMapId), isNull(goalMaps.deletedAt)))
		.limit(1);
	if (!gmRows[0]) {
		return yield* new GoalMapNotFoundError({ goalMapId: input.goalMapId });
	}

	const base = {
		goalMapId: input.goalMapId,
		name: input.name,
		type: input.type,
		orderIndex: input.orderIndex,
		color: input.color ?? null,
		nodeIds: input.nodeIds,
	};

	// A configuration named on the wire must belong to this Goal Map; mapping a
	// segment onto another map's configuration would leak it into that design.
	if (input.configId) {
		const owned = yield* db
			.select({ id: segmentConfigs.id })
			.from(segmentConfigs)
			.where(
				and(
					eq(segmentConfigs.id, input.configId),
					eq(segmentConfigs.goalMapId, input.goalMapId),
					isNull(segmentConfigs.deletedAt),
				),
			)
			.limit(1);
		if (!owned[0]) {
			return yield* new SegmentConfigNotFoundError({ configId: input.configId });
		}
	}

	if (input.id) {
		// frameBounds is only written when the client sends it (frame drag/
		// resize). Rename/recolor from the Segment dialog omit the field so a
		// teacher's modeled box survives metadata edits instead of resetting
		// to auto-fit. The configuration is kept unless one is named.
		const values = {
			...base,
			...(input.configId ? { configId: input.configId } : {}),
			...(input.frameBounds === undefined ? {} : { frameBounds: input.frameBounds }),
		};
		yield* db
			.update(mapSegments)
			.set(values)
			.where(and(eq(mapSegments.id, input.id), isNull(mapSegments.deletedAt)));
		return { id: input.id };
	}

	// New segments join the configuration the dialog is showing, or the
	// configuration of their legacy model when the caller did not name one.
	const configId =
		input.configId ??
		(yield* ensureSegmentConfig(
			input.goalMapId,
			LEGACY_CONFIG_NAMES[input.type],
			input.type === "depth-topic" ? 1 : 0,
		)).id;

	const [row] = yield* db
		.insert(mapSegments)
		.values({
			...base,
			configId,
			frameBounds: input.frameBounds ?? null,
			id: crypto.randomUUID(),
		})
		.returning({ id: mapSegments.id });
	return { id: row.id };
});

export const deleteSegment = Effect.fn("deleteSegment")(function* (input: DeleteSegmentInput) {
	const db = yield* Database;
	yield* db
		.update(mapSegments)
		.set({ deletedAt: new Date() })
		.where(and(eq(mapSegments.id, input.id), isNull(mapSegments.deletedAt)));
	return true;
});

/** Soft-delete existing depth-topic segments, then store the fresh grouping. */
export const replaceDepthSegments = Effect.fn("replaceDepthSegments")(function* (
	input: AutoSegmentInput,
	nodeIdGroups: string[][],
) {
	const db = yield* Database;

	const gmRows = yield* db
		.select({ id: goalMaps.id })
		.from(goalMaps)
		.where(and(eq(goalMaps.id, input.goalMapId), isNull(goalMaps.deletedAt)))
		.limit(1);
	if (!gmRows[0]) {
		return yield* new GoalMapNotFoundError({ goalMapId: input.goalMapId });
	}

	const config = yield* ensureSegmentConfig(
		input.goalMapId,
		LEGACY_CONFIG_NAMES["depth-topic"],
		1,
	);

	yield* db
		.update(mapSegments)
		.set({ deletedAt: new Date() })
		.where(
			and(
				eq(mapSegments.goalMapId, input.goalMapId),
				or(
					eq(mapSegments.configId, config.id),
					and(isNull(mapSegments.configId), eq(mapSegments.type, "depth-topic")),
				),
				isNull(mapSegments.deletedAt),
			),
		);

	const created: MapSegmentOutput[] = [];
	for (const [index, nodeIds] of nodeIdGroups.entries()) {
		if (nodeIds.length === 0) continue;
		const name = `Depth Level ${index + 1}`;
		const color = SEGMENT_COLOR_PALETTE[index % SEGMENT_COLOR_PALETTE.length];
		const [row] = yield* db
			.insert(mapSegments)
			.values({
				id: crypto.randomUUID(),
				goalMapId: input.goalMapId,
				configId: config.id,
				name,
				type: "depth-topic",
				orderIndex: index,
				color,
				nodeIds,
			})
			.returning({ id: mapSegments.id });
		created.push({
			id: row.id,
			goalMapId: input.goalMapId,
			configId: config.id,
			name,
			type: "depth-topic",
			orderIndex: index,
			color,
			nodeIds,
			frameBounds: null,
		});
	}

	return created;
});

/**
 * Depth-topic auto segmentation: compute depth levels from the goal map
 * graph and store them, replacing previous depth-topic segments.
 * Paragraph segments are left untouched.
 */
export const autoSegmentByDepth = Effect.fn("autoSegmentByDepth")(function* (
	input: AutoSegmentInput,
) {
	const db = yield* Database;

	const gmRows = yield* db
		.select({ nodes: goalMaps.nodes, edges: goalMaps.edges })
		.from(goalMaps)
		.where(and(eq(goalMaps.id, input.goalMapId), isNull(goalMaps.deletedAt)))
		.limit(1);
	const gm = gmRows[0];
	if (!gm) {
		return yield* new GoalMapNotFoundError({ goalMapId: input.goalMapId });
	}

	const nodes = (Array.isArray(gm.nodes) ? gm.nodes : []) as Array<{
		id: string;
		type: string;
	}>;
	const edges = (Array.isArray(gm.edges) ? gm.edges : []) as Array<{
		id: string;
		source: string;
		target: string;
	}>;

	const nodeIdGroups = computeDepthSegments(nodes as never, edges as never);

	return yield* replaceDepthSegments(input, nodeIdGroups);
});
