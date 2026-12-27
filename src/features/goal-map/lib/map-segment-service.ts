import { and, asc, eq, inArray, isNull, ne } from "drizzle-orm";
import { Data, Effect, Schema } from "effect";

import {
	descendantSegmentIds,
	sortParentsFirst,
	validateParent,
	withEffectiveNodeIds,
} from "@/features/goal-map/lib/segment-tree";
import { computeDepthSegments } from "@/features/goal-map/lib/segmentation";
import { GoalMapNotFoundError } from "@/lib/errors";
import { NonEmpty } from "@/lib/validation-schemas";
import { Database } from "@/server/db/client";
import { assignments, goalMaps, mapSegments, segmentConfigs } from "@/server/db/schema/app-schema";

import { SEGMENT_COLOR_PALETTE } from "./segment-colors";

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

// Free-form outline stored as percentages of frameBounds, so it keeps its
// shape when the frame is dragged or resized. Null/undefined = rectangle.
export const FramePointInput = Schema.Struct({
	x: Schema.Number,
	y: Schema.Number,
});
export type FramePointInput = typeof FramePointInput.Type;
export const FramePolygonInput = Schema.Array(FramePointInput);
export type FramePolygonInput = typeof FramePolygonInput.Type;

export const SaveSegmentInput = Schema.Struct({
	goalMapId: NonEmpty("Goal map ID"),
	id: Schema.optional(Schema.String),
	name: NonEmpty("Segment name"),
	orderIndex: Schema.Int,
	// Segmentation configuration the segment belongs to.
	configId: NonEmpty("Segment configuration"),
	// Optional group color as a hex string (e.g. "#2563eb").
	color: Schema.optional(Schema.Union(Schema.Null, NonEmpty("Segment color"))),
	nodeIds: Schema.Array(Schema.String),
	// Nested-segment parent inside the same configuration. Omitted = keep the
	// stored parent (frame drags and renames must not flatten the tree), null =
	// move the segment to the root level.
	parentId: Schema.optional(Schema.Union(Schema.Null, NonEmpty("Parent segment"))),
	frameBounds: Schema.optional(Schema.Union(Schema.Null, FrameBoundsInput)),
	framePolygon: Schema.optional(Schema.Union(Schema.Null, FramePolygonInput)),
	// Locked segments keep their frame position/size in the editor. Omitted =
	// keep the stored lock flag (rename/reorder/frame drag omit it).
	locked: Schema.optional(Schema.Boolean),
	// Frame rotation in degrees around the box centre. Omitted = keep stored.
	rotation: Schema.optional(Schema.Number),
});
export type SaveSegmentInput = typeof SaveSegmentInput.Type;

/** The chosen parent segment is unusable: missing, elsewhere, or cyclic. */
export class InvalidSegmentParentError extends Data.TaggedError("InvalidSegmentParentError")<{
	reason: "missing" | "self" | "cycle" | "config";
}> {}

export class SegmentConfigNotFoundError extends Data.TaggedError("SegmentConfigNotFoundError")<{
	configId: string;
}> {}

export const DeleteSegmentInput = Schema.Struct({
	id: NonEmpty("Segment ID"),
});
export type DeleteSegmentInput = typeof DeleteSegmentInput.Type;

export const SaveSegmentConfigInput = Schema.Struct({
	goalMapId: NonEmpty("Goal map ID"),
	name: NonEmpty("Configuration name"),
});
export type SaveSegmentConfigInput = typeof SaveSegmentConfigInput.Type;

export const RenameSegmentConfigInput = Schema.Struct({
	goalMapId: NonEmpty("Goal map ID"),
	id: NonEmpty("Configuration ID"),
	name: NonEmpty("Configuration name"),
});
export type RenameSegmentConfigInput = typeof RenameSegmentConfigInput.Type;

export const DeleteSegmentConfigInput = Schema.Struct({
	goalMapId: NonEmpty("Goal map ID"),
	id: NonEmpty("Configuration ID"),
});
export type DeleteSegmentConfigInput = typeof DeleteSegmentConfigInput.Type;

export const DuplicateSegmentConfigInput = DeleteSegmentConfigInput;
export type DuplicateSegmentConfigInput = typeof DuplicateSegmentConfigInput.Type;

export const AutoSegmentInput = Schema.Struct({
	goalMapId: NonEmpty("Goal map ID"),
	// Configuration the generated segments belong to.
	configId: NonEmpty("Configuration ID"),
});
export type AutoSegmentInput = typeof AutoSegmentInput.Type;

export type MapSegmentOutput = {
	id: string;
	goalMapId: string;
	configId: string;
	/** Parent segment in the same configuration; null = root segment. */
	parentId: string | null;
	name: string;
	orderIndex: number;
	color: string | null;
	/** Effective membership: direct concepts plus everything descendants own. */
	nodeIds: string[];
	frameBounds: FrameBoundsInput | null;
	framePolygon: FramePolygonInput | null;
	/** True while the frame is locked in the goal-map editor. */
	locked: boolean;
	/** Frame rotation in degrees around the box centre (0 = upright). */
	rotation: number;
};

export type SegmentConfigOutput = {
	id: string;
	goalMapId: string;
	name: string;
	orderIndex: number;
	segmentCount: number;
	/** Titles of assignments that offer this configuration. */
	usedByAssignments: string[];
};

/** A live assignment offers this configuration, so removing it would break the task. */
export class SegmentConfigInUseError extends Data.TaggedError("SegmentConfigInUseError")<{
	configId: string;
	assignmentTitles: readonly string[];
}> {}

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

function usesConfiguration(
	assignment: Pick<typeof assignments.$inferSelect, "groupConfigIds" | "allowedConfigIds">,
	id: string,
) {
	return assignment.groupConfigIds
		? Object.values(assignment.groupConfigIds).includes(id)
		: assignment.allowedConfigIds.includes(id);
}

/** Ordered configurations; an empty map starts with a single configuration. */
export const listSegmentConfigs = Effect.fn("listSegmentConfigs")(function* (
	input: ListSegmentsInput,
) {
	const db = yield* Database;

	let configs = yield* db
		.select()
		.from(segmentConfigs)
		.where(and(eq(segmentConfigs.goalMapId, input.goalMapId), isNull(segmentConfigs.deletedAt)))
		.orderBy(asc(segmentConfigs.orderIndex), asc(segmentConfigs.createdAt));

	if (configs.length === 0) {
		const created = yield* ensureSegmentConfig(input.goalMapId, DEFAULT_CONFIG_NAME, 0);
		configs = [created];
	}

	// One pass over the map's segments gives each configuration its size.
	const segmentRows = yield* db
		.select({ configId: mapSegments.configId })
		.from(mapSegments)
		.where(and(eq(mapSegments.goalMapId, input.goalMapId), isNull(mapSegments.deletedAt)));

	const assignmentRows = yield* db
		.select({
			title: assignments.title,
			allowedConfigIds: assignments.allowedConfigIds,
			groupConfigIds: assignments.groupConfigIds,
		})
		.from(assignments)
		.where(and(eq(assignments.goalMapId, input.goalMapId), isNull(assignments.deletedAt)));

	return configs.map((row): SegmentConfigOutput => {
		const own = segmentRows.filter((segment) => segment.configId === row.id);
		return {
			id: row.id,
			goalMapId: row.goalMapId,
			name: row.name,
			orderIndex: row.orderIndex,
			segmentCount: own.length,
			usedByAssignments: assignmentRows
				.filter((assignment) => usesConfiguration(assignment, row.id))
				.map((assignment) => assignment.title),
		};
	});
});

/** Next free position in a map's configuration list. */
const nextConfigOrder = (goalMapId: string) =>
	Effect.gen(function* () {
		const db = yield* Database;
		const rows = yield* db
			.select({ orderIndex: segmentConfigs.orderIndex })
			.from(segmentConfigs)
			.where(and(eq(segmentConfigs.goalMapId, goalMapId), isNull(segmentConfigs.deletedAt)));
		return rows.reduce((max, row) => Math.max(max, row.orderIndex), -1) + 1;
	});

/** Load a configuration that belongs to the map, or fail with NotFound. */
const requireSegmentConfig = (goalMapId: string, id: string) =>
	Effect.gen(function* () {
		const db = yield* Database;
		const rows = yield* db
			.select()
			.from(segmentConfigs)
			.where(
				and(
					eq(segmentConfigs.id, id),
					eq(segmentConfigs.goalMapId, goalMapId),
					isNull(segmentConfigs.deletedAt),
				),
			)
			.limit(1);
		if (!rows[0]) return yield* new SegmentConfigNotFoundError({ configId: id });
		return rows[0];
	});

export const createSegmentConfig = Effect.fn("createSegmentConfig")(function* (
	input: SaveSegmentConfigInput,
) {
	const db = yield* Database;
	const goalMap = yield* db
		.select({ id: goalMaps.id })
		.from(goalMaps)
		.where(and(eq(goalMaps.id, input.goalMapId), isNull(goalMaps.deletedAt)))
		.limit(1);
	if (!goalMap[0]) return yield* new GoalMapNotFoundError({ goalMapId: input.goalMapId });

	const orderIndex = yield* nextConfigOrder(input.goalMapId);
	const [created] = yield* db
		.insert(segmentConfigs)
		.values({
			id: crypto.randomUUID(),
			goalMapId: input.goalMapId,
			name: input.name.trim(),
			orderIndex,
		})
		.returning({ id: segmentConfigs.id });
	return { id: created.id };
});

export const renameSegmentConfig = Effect.fn("renameSegmentConfig")(function* (
	input: RenameSegmentConfigInput,
) {
	const db = yield* Database;
	yield* requireSegmentConfig(input.goalMapId, input.id);
	yield* db
		.update(segmentConfigs)
		.set({ name: input.name.trim() })
		.where(and(eq(segmentConfigs.id, input.id), eq(segmentConfigs.goalMapId, input.goalMapId)));
	return { id: input.id };
});

/** Copy a configuration and its segments; the copy is independent. */
export const duplicateSegmentConfig = Effect.fn("duplicateSegmentConfig")(function* (
	input: DuplicateSegmentConfigInput,
) {
	const db = yield* Database;
	const source = yield* requireSegmentConfig(input.goalMapId, input.id);

	const segments = yield* db
		.select()
		.from(mapSegments)
		.where(
			and(
				eq(mapSegments.goalMapId, input.goalMapId),
				eq(mapSegments.configId, input.id),
				isNull(mapSegments.deletedAt),
			),
		)
		.orderBy(asc(mapSegments.orderIndex), asc(mapSegments.createdAt));

	const orderIndex = yield* nextConfigOrder(input.goalMapId);
	const [created] = yield* db
		.insert(segmentConfigs)
		.values({
			id: crypto.randomUUID(),
			goalMapId: input.goalMapId,
			name: `${source.name} (copy)`,
			orderIndex,
		})
		.returning({ id: segmentConfigs.id });

	if (segments.length > 0) {
		// New ids for every row, and parents inserted before their children so
		// the remapped parent_id always points at a row that already exists.
		const idMap = new Map(segments.map((segment) => [segment.id, crypto.randomUUID()]));
		const rowsById = new Map(segments.map((segment) => [segment.id, segment]));
		const ordered = sortParentsFirst(segments.map(treeItem))
			.map((item) => rowsById.get(item.id))
			.filter((row): row is SegmentRow => Boolean(row));
		yield* db.insert(mapSegments).values(
			ordered.map((segment) => ({
				id: idMap.get(segment.id) ?? crypto.randomUUID(),
				goalMapId: input.goalMapId,
				configId: created.id,
				parentId: segment.parentId ? (idMap.get(segment.parentId) ?? null) : null,
				name: segment.name,
				orderIndex: segment.orderIndex,
				color: segment.color,
				nodeIds: Array.isArray(segment.nodeIds) ? segment.nodeIds : [],
				frameBounds: segment.frameBounds,
				framePolygon: segment.framePolygon,
				locked: segment.locked,
				rotation: segment.rotation,
			})),
		);
	}

	return { id: created.id };
});

/**
 * Copy every configuration and segment of one Goal Map into another, which is
 * what Save As needs so the copy can be assigned without redrawing its designs.
 * The copy is independent: new ids, and no row is shared with the source.
 */
export const copyGoalMapSegments = Effect.fn("copyGoalMapSegments")(function* (
	sourceGoalMapId: string,
	targetGoalMapId: string,
) {
	const db = yield* Database;

	const sourceConfigs = yield* db
		.select()
		.from(segmentConfigs)
		.where(and(eq(segmentConfigs.goalMapId, sourceGoalMapId), isNull(segmentConfigs.deletedAt)))
		.orderBy(asc(segmentConfigs.orderIndex), asc(segmentConfigs.createdAt));

	if (sourceConfigs.length === 0) return { configs: 0, segments: 0 };

	const configIdMap = new Map<string, string>();
	const configCopies = sourceConfigs.map((config) => {
		const id = crypto.randomUUID();
		configIdMap.set(config.id, id);
		return {
			id,
			goalMapId: targetGoalMapId,
			name: config.name,
			orderIndex: config.orderIndex,
		};
	});
	yield* db.insert(segmentConfigs).values(configCopies);

	const sourceSegments = yield* db
		.select()
		.from(mapSegments)
		.where(
			and(
				eq(mapSegments.goalMapId, sourceGoalMapId),
				inArray(
					mapSegments.configId,
					sourceConfigs.map((config) => config.id),
				),
				isNull(mapSegments.deletedAt),
			),
		)
		.orderBy(asc(mapSegments.orderIndex), asc(mapSegments.createdAt));

	if (sourceSegments.length > 0) {
		// The copy is a new tree: every parent id is remapped, and parents are
		// inserted before their children.
		const idMap = new Map(sourceSegments.map((segment) => [segment.id, crypto.randomUUID()]));
		const rowsById = new Map(sourceSegments.map((segment) => [segment.id, segment]));
		const ordered = sortParentsFirst(sourceSegments.map(treeItem))
			.map((item) => rowsById.get(item.id))
			.filter((row): row is SegmentRow => Boolean(row));
		yield* db.insert(mapSegments).values(
			ordered.map((segment) => ({
				id: idMap.get(segment.id) ?? crypto.randomUUID(),
				goalMapId: targetGoalMapId,
				configId: segment.configId ? (configIdMap.get(segment.configId) ?? null) : null,
				parentId: segment.parentId ? (idMap.get(segment.parentId) ?? null) : null,
				name: segment.name,
				orderIndex: segment.orderIndex,
				color: segment.color,
				nodeIds: Array.isArray(segment.nodeIds) ? segment.nodeIds : [],
				frameBounds: segment.frameBounds,
				framePolygon: segment.framePolygon,
				locked: segment.locked,
				rotation: segment.rotation,
			})),
		);
	}

	return { configs: configCopies.length, segments: sourceSegments.length };
});

export const deleteSegmentConfig = Effect.fn("deleteSegmentConfig")(function* (
	input: DeleteSegmentConfigInput,
) {
	const db = yield* Database;
	yield* requireSegmentConfig(input.goalMapId, input.id);

	// A live assignment offers this configuration; deleting it would leave the
	// task without the segments its learners are meant to work through.
	const assignmentRows = yield* db
		.select({
			title: assignments.title,
			allowedConfigIds: assignments.allowedConfigIds,
			groupConfigIds: assignments.groupConfigIds,
		})
		.from(assignments)
		.where(and(eq(assignments.goalMapId, input.goalMapId), isNull(assignments.deletedAt)));
	const assignmentTitles = assignmentRows
		.filter((assignment) => usesConfiguration(assignment, input.id))
		.map((assignment) => assignment.title);
	if (assignmentTitles.length > 0) {
		return yield* new SegmentConfigInUseError({ configId: input.id, assignmentTitles });
	}

	const now = new Date();
	// Soft-delete the segments with their configuration so no orphaned step can
	// show up in the editor or the learner bar.
	yield* db
		.update(mapSegments)
		.set({ deletedAt: now })
		.where(
			and(
				eq(mapSegments.goalMapId, input.goalMapId),
				eq(mapSegments.configId, input.id),
				isNull(mapSegments.deletedAt),
			),
		);
	yield* db
		.update(segmentConfigs)
		.set({ deletedAt: now })
		.where(and(eq(segmentConfigs.id, input.id), eq(segmentConfigs.goalMapId, input.goalMapId)));
	return true;
});

/**
 * One concept belongs to at most one segment of a configuration. Saving a
 * segment removes its concepts from the configuration's other segments.
 * Segments in `keepOwnerIds` (the saved segment itself and its descendants)
 * keep what they own: a descendant's concepts already reach the parent through
 * the tree, so the parent must not steal them back.
 */
const claimConcepts = (
	goalMapId: string,
	configId: string,
	segmentId: string,
	nodeIds: readonly string[],
	keepOwnerIds: ReadonlySet<string>,
) =>
	Effect.gen(function* () {
		if (nodeIds.length === 0) return;
		const db = yield* Database;
		const siblings = yield* db
			.select({ id: mapSegments.id, nodeIds: mapSegments.nodeIds })
			.from(mapSegments)
			.where(
				and(
					eq(mapSegments.goalMapId, goalMapId),
					eq(mapSegments.configId, configId),
					ne(mapSegments.id, segmentId),
					isNull(mapSegments.deletedAt),
				),
			);

		for (const sibling of siblings) {
			if (keepOwnerIds.has(sibling.id)) continue;
			const current = Array.isArray(sibling.nodeIds) ? sibling.nodeIds : [];
			const next = current.filter((id) => !nodeIds.includes(id));
			if (next.length !== current.length) {
				yield* db
					.update(mapSegments)
					.set({ nodeIds: next })
					.where(eq(mapSegments.id, sibling.id));
			}
		}
	});

/** Default group colors used when none is chosen (auto depth-topic levels). */
export { SEGMENT_COLOR_PALETTE };

function toFramePolygon(value: unknown): FramePolygonInput | null {
	if (!Array.isArray(value)) return null;
	const points = value.filter((point): point is FramePointInput => {
		if (!point || typeof point !== "object") return false;
		const candidate = point as { x?: unknown; y?: unknown };
		return (
			typeof candidate.x === "number" &&
			Number.isFinite(candidate.x) &&
			typeof candidate.y === "number" &&
			Number.isFinite(candidate.y)
		);
	});
	return points.length >= 3 ? points : null;
}

type SegmentRow = typeof mapSegments.$inferSelect;

/** Row as a tree item so the shared segment-tree helpers can read it. */
const treeItem = (row: SegmentRow) => ({
	id: row.id,
	parentId: row.parentId,
	configId: row.configId,
	orderIndex: row.orderIndex,
	nodeIds: Array.isArray(row.nodeIds) ? (row.nodeIds as string[]) : [],
});

export const listSegments = Effect.fn("listSegments")(function* (input: ListSegmentsInput) {
	const db = yield* Database;
	const rows = yield* db
		.select()
		.from(mapSegments)
		.where(and(eq(mapSegments.goalMapId, input.goalMapId), isNull(mapSegments.deletedAt)))
		.orderBy(asc(mapSegments.orderIndex), asc(mapSegments.createdAt));

	const flat = rows.flatMap((row) => {
		// Rows restored from before configurations may lack one; they are never
		// part of a visible design.
		if (!row.configId) return [];
		return [
			{
				id: row.id,
				goalMapId: row.goalMapId,
				configId: row.configId,
				parentId: row.parentId ?? null,
				name: row.name,
				orderIndex: row.orderIndex,
				color: row.color,
				nodeIds: Array.isArray(row.nodeIds) ? row.nodeIds : [],
				frameBounds:
					row.frameBounds &&
					typeof row.frameBounds === "object" &&
					!Array.isArray(row.frameBounds)
						? (row.frameBounds as FrameBoundsInput)
						: null,
				framePolygon: toFramePolygon(row.framePolygon),
				locked: row.locked,
				rotation: row.rotation ?? 0,
			},
		];
	});

	// The stored column holds direct ownership; consumers (visibility, learner
	// bar, analyzer) need the effective membership of a nested segment.
	const effective = new Map(
		withEffectiveNodeIds(flat).map((segment) => [segment.id, segment.nodeIds]),
	);
	return flat.map((segment) => ({
		...segment,
		nodeIds: effective.get(segment.id) ?? segment.nodeIds,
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
		configId: input.configId,
		name: input.name,
		orderIndex: input.orderIndex,
		color: input.color ?? null,
		nodeIds: input.nodeIds,
	};

	// A configuration named on the wire must belong to this Goal Map; mapping a
	// segment onto another map's configuration would leak it into that design.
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

	// The configuration's live rows: parent validation and descendant
	// ownership both read the stored tree before anything is written.
	const configRows = yield* db
		.select()
		.from(mapSegments)
		.where(and(eq(mapSegments.configId, input.configId), isNull(mapSegments.deletedAt)));

	if (input.id) {
		const tree = configRows.map(treeItem);
		if (input.parentId !== undefined && input.parentId !== null) {
			const validation = validateParent(tree, input.id, input.parentId);
			if (!validation.ok) {
				return yield* new InvalidSegmentParentError({ reason: validation.reason });
			}
		}
		const descendantIds = descendantSegmentIds(tree, input.id);
		// A parent never stores a concept one of its descendants owns directly:
		// the child already contributes it to the parent's effective membership.
		const ownedByDescendants = new Set<string>();
		for (const row of configRows) {
			if (!descendantIds.has(row.id)) continue;
			for (const nodeId of Array.isArray(row.nodeIds) ? row.nodeIds : []) {
				ownedByDescendants.add(nodeId);
			}
		}
		const nodeIds = input.nodeIds.filter((nodeId) => !ownedByDescendants.has(nodeId));

		// frameBounds/framePolygon are only written when the client sends them
		// (frame drag/resize). Rename/recolor from the Segment dialog omit the
		// fields so a teacher's modeled box keeps its shape instead of
		// resetting to auto-fit. parentId follows the same rule: omitted keeps
		// the stored parent.
		const values = {
			...base,
			nodeIds,
			...(input.parentId !== undefined ? { parentId: input.parentId } : {}),
			...(input.frameBounds === undefined ? {} : { frameBounds: input.frameBounds }),
			...(input.framePolygon === undefined ? {} : { framePolygon: input.framePolygon }),
			...(input.locked === undefined ? {} : { locked: input.locked }),
			...(input.rotation === undefined ? {} : { rotation: input.rotation }),
		};
		yield* db
			.update(mapSegments)
			.set(values)
			.where(and(eq(mapSegments.id, input.id), isNull(mapSegments.deletedAt)));

		yield* claimConcepts(
			input.goalMapId,
			input.configId,
			input.id,
			nodeIds,
			new Set([input.id, ...descendantIds]),
		);
		// Reparenting can put a subtree under an ancestor that directly lists
		// one of the subtree's concepts. The tree makes that concept reach the
		// ancestor already, so drop the duplicate from every ancestor.
		const updatedRows = yield* db
			.select()
			.from(mapSegments)
			.where(and(eq(mapSegments.configId, input.configId), isNull(mapSegments.deletedAt)));
		const updatedById = new Map(updatedRows.map((row) => [row.id, row]));
		const subtreeIds = [input.id, ...descendantIds];
		const ownedBySubtree = new Set<string>();
		for (const id of subtreeIds) {
			const row = updatedById.get(id);
			if (!row) continue;
			for (const nodeId of Array.isArray(row.nodeIds) ? row.nodeIds : []) {
				ownedBySubtree.add(nodeId);
			}
		}
		if (ownedBySubtree.size > 0) {
			let ancestorId = updatedById.get(input.id)?.parentId ?? null;
			const visited = new Set<string>();
			while (ancestorId && !visited.has(ancestorId)) {
				visited.add(ancestorId);
				const ancestor = updatedById.get(ancestorId);
				if (!ancestor) break;
				const current = Array.isArray(ancestor.nodeIds) ? ancestor.nodeIds : [];
				const next = current.filter((nodeId) => !ownedBySubtree.has(nodeId));
				if (next.length !== current.length) {
					yield* db
						.update(mapSegments)
						.set({ nodeIds: next })
						.where(eq(mapSegments.id, ancestor.id));
				}
				ancestorId = ancestor.parentId ?? null;
			}
		}
		return { id: input.id };
	}

	// New segments join the configuration the dialog is showing.
	let parentId: string | null = input.parentId ?? null;
	if (parentId) {
		const validation = validateParent(configRows.map(treeItem), null, parentId);
		if (!validation.ok) {
			return yield* new InvalidSegmentParentError({ reason: validation.reason });
		}
	}
	const segmentId = crypto.randomUUID();
	yield* db.insert(mapSegments).values({
		...base,
		id: segmentId,
		parentId,
		frameBounds: input.frameBounds ?? null,
		framePolygon: input.framePolygon ?? null,
		locked: input.locked ?? false,
		rotation: input.rotation ?? 0,
	});
	yield* claimConcepts(
		input.goalMapId,
		input.configId,
		segmentId,
		input.nodeIds,
		new Set([segmentId]),
	);
	return { id: segmentId };
});

export const deleteSegment = Effect.fn("deleteSegment")(function* (input: DeleteSegmentInput) {
	const db = yield* Database;
	const rows = yield* db
		.select({ id: mapSegments.id, configId: mapSegments.configId })
		.from(mapSegments)
		.where(and(eq(mapSegments.id, input.id), isNull(mapSegments.deletedAt)))
		.limit(1);
	const target = rows[0];
	if (!target) return true;

	// Deleting a segment takes its subtree with it: a child whose parent is
	// gone would keep contributing concepts to a frame that no longer exists.
	let ids = [target.id];
	if (target.configId) {
		const configRows = yield* db
			.select()
			.from(mapSegments)
			.where(and(eq(mapSegments.configId, target.configId), isNull(mapSegments.deletedAt)));
		for (const descendantId of descendantSegmentIds(configRows.map(treeItem), target.id)) {
			ids.push(descendantId);
		}
	}

	yield* db
		.update(mapSegments)
		.set({ deletedAt: new Date() })
		.where(and(inArray(mapSegments.id, ids), isNull(mapSegments.deletedAt)));
	return true;
});

/** Soft-delete the configuration's existing segments, then store the fresh grouping. */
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

	const config = yield* requireSegmentConfig(input.goalMapId, input.configId);

	yield* db
		.update(mapSegments)
		.set({ deletedAt: new Date() })
		.where(
			and(
				eq(mapSegments.goalMapId, input.goalMapId),
				eq(mapSegments.configId, config.id),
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
				orderIndex: index,
				color,
				nodeIds,
			})
			.returning({ id: mapSegments.id });
		created.push({
			id: row.id,
			goalMapId: input.goalMapId,
			configId: config.id,
			parentId: null,
			name,
			orderIndex: index,
			color,
			nodeIds,
			frameBounds: null,
			framePolygon: null,
			locked: false,
			rotation: 0,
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
