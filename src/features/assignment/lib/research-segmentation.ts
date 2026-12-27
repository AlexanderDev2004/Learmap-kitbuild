import { and, eq, isNull } from "drizzle-orm";
import { Effect, Schema } from "effect";

import { listSegments } from "@/features/goal-map/lib/map-segment-service";
import { computeDepthSegments } from "@/features/goal-map/lib/segmentation";
import type { GroupConfigMap } from "@/lib/study-group-config";
import { Database } from "@/server/db/client";
import { goalMaps } from "@/server/db/schema/app-schema";

const isGraph = Schema.is(
	Schema.Struct({
		nodes: Schema.Array(
			Schema.Struct({ id: Schema.NonEmptyString, type: Schema.optional(Schema.String) }),
		),
		edges: Schema.Array(Schema.Struct({ source: Schema.String, target: Schema.String })),
	}),
);

// Compare the concepts introduced together, independent of presentation order
// and whether each segment also includes all previously introduced concepts.
function partition(groups: Set<string>[], conceptCount: number) {
	if (groups.length < 2) return null;
	const seen = new Set<string>();
	const parts: string[] = [];
	let cumulative = true;
	let disjoint = true;
	for (const group of groups) {
		const added = [...group].filter((id) => !seen.has(id));
		if (!added.length) return null;
		cumulative &&= group.size === seen.size + added.length;
		disjoint &&= group.size === added.length;
		if (!cumulative && !disjoint) return null;
		for (const id of added) seen.add(id);
		parts.push(JSON.stringify(added.sort()));
	}
	return seen.size === conceptCount ? JSON.stringify(parts.sort()) : null;
}

/** After configuration ID validation, check structure only. A teacher must
 * still review whether the non-depth groups represent meaningful topics. */
export const validateResearchSegmentation = Effect.fn("validateResearchSegmentation")(function* (
	goalMapId: string,
	groupConfigIds: GroupConfigMap,
) {
	const db = yield* Database;
	const [graph] = yield* db
		.select({ nodes: goalMaps.nodes, edges: goalMaps.edges })
		.from(goalMaps)
		.where(and(eq(goalMaps.id, goalMapId), isNull(goalMaps.deletedAt)))
		.limit(1);
	if (!isGraph(graph)) return "Research requires a valid Goal Map";
	const nodes = new Map(graph.nodes.map((node) => [node.id, node.type]));
	if (
		nodes.size !== graph.nodes.length ||
		graph.edges.some((edge) => !nodes.has(edge.source) || !nodes.has(edge.target))
	) {
		return "Fix duplicate nodes or missing edge endpoints on the Goal Map";
	}
	const depth = computeDepthSegments(graph.nodes, graph.edges).map((ids) => new Set(ids));
	if (depth.length < 2) return "Research requires at least two concept depth levels";

	// listSegments returns ordered, live membership including inherited concepts.
	const segments = yield* listSegments({ goalMapId });
	const designs: Set<string>[][] = [];
	for (const configId of [groupConfigIds.control, groupConfigIds.experiment]) {
		const groups: Set<string>[] = [];
		for (const segment of segments) {
			if (segment.configId !== configId) continue;
			if (segment.nodeIds.some((id) => !nodes.has(id)))
				return "Remove unknown nodes from research segments";
			groups.push(new Set(segment.nodeIds.filter((id) => nodes.get(id) === "text")));
		}
		designs.push(groups);
	}
	const isDepth = (groups: Set<string>[]) =>
		groups.length === depth.length &&
		groups.every(
			(group, i) =>
				group.size === depth[i].size && [...group].every((id) => depth[i].has(id)),
		);
	const [control, experiment] = designs;
	if (isDepth(control) === isDepth(experiment)) {
		return "Map exactly one group to the Goal Map’s cumulative depth levels, in order";
	}
	const count = depth[depth.length - 1].size;
	const topic = partition(isDepth(control) ? experiment : control, count);
	if (!topic)
		return "Use at least two non-empty topic segments covering every concept, either disjoint or strictly cumulative";
	if (topic === partition(depth, count))
		return "Group concepts by topic differently from the depth levels";
	return null;
});
