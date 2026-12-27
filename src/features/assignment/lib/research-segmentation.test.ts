import * as SqliteDrizzle from "@effect/sql-drizzle/Sqlite";
import { LibsqlClient } from "@effect/sql-libsql";
import { createClient } from "@libsql/client";
import { Effect, Layer } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { validateResearchSegmentation } from "./research-segmentation";

const nodes = ["a", "b", "c", "d"]
	.map((id) => ({ id, type: "text" }))
	.concat({ id: "link", type: "connector" });
const edges = [
	{ source: "a", target: "link" },
	{ source: "link", target: "b" },
	{ source: "a", target: "c" },
	{ source: "c", target: "d" },
];
const all = ["d", "a", "b", "c"];
const depth = [["a"], ["c", "b", "a"], all];
const topic = [
	["a", "link", "b"],
	["c", "d"],
];

async function validate(control: string[][], experiment = depth, graphEdges = edges) {
	const raw = createClient({ url: "file::memory:" });
	try {
		await raw.executeMultiple(`
			CREATE TABLE goal_maps (id, nodes, edges, deleted_at);
			CREATE TABLE map_segments (id, goal_map_id, config_id, parent_id, name, order_index,
				color, node_ids, frame_bounds, frame_polygon, locked, rotation, created_at, updated_at, deleted_at);
			INSERT INTO map_segments (goal_map_id, config_id, node_ids, deleted_at) VALUES
				('map', 'x', '[]', 1), ('other', 'x', '[]', NULL), ('map', 'unused', '[]', NULL);
		`);
		await raw.execute({
			sql: "INSERT INTO goal_maps VALUES ('map', ?, ?, NULL)",
			args: [JSON.stringify(nodes), JSON.stringify(graphEdges)],
		});
		for (const [configId, groups] of Object.entries({ x: control, y: experiment })) {
			for (const [index, group] of [...groups.entries()].reverse()) {
				await raw.execute({
					sql: "INSERT INTO map_segments (id, goal_map_id, config_id, name, order_index, node_ids) VALUES (?, 'map', ?, 'Depth', ?, ?)",
					args: [`${configId}${index}`, configId, index, JSON.stringify(group)],
				});
			}
		}
		const layer = SqliteDrizzle.layer.pipe(
			Layer.provide(LibsqlClient.layer({ liveClient: raw })),
		);
		return await Effect.runPromise(
			validateResearchSegmentation("map", { control: "x", experiment: "y" }).pipe(
				Effect.provide(layer),
			),
		);
	} finally {
		raw.close();
	}
}

describe("validateResearchSegmentation", () => {
	it("uses active concept membership and segment order, not labels or group orientation", async () => {
		expect(await validate(topic)).toBeNull();
		expect(await validate(depth, [["a", "b"], all])).toBeNull();
	});
	it("requires exactly one ordered depth design computed from the graph", async () => {
		expect(await validate(depth)).toContain("exactly one");
		expect(await validate(topic, [...depth].reverse())).toContain("exactly one");
		expect(await validate(topic, depth, [])).toContain("depth levels");
	});
	it("rejects the same depth partition presented separately or in another order", async () => {
		expect(await validate([["d"], ["b", "c"], ["a"]])).toContain("differently");
		expect(await validate([["a"], ["a", "d"], all])).toContain("differently");
	});
	it.each([
		{ reason: "empty configuration", groups: [] },
		{ reason: "full map only", groups: [all] },
		{ reason: "connector only", groups: [["link"], all] },
		{ reason: "missing concept", groups: [["a"], ["c", "d"]] },
		{
			reason: "stale concept",
			groups: [
				["a", "b", "unknown"],
				["c", "d"],
			],
		},
		{
			reason: "partial overlap",
			groups: [
				["a", "b"],
				["b", "c", "d"],
			],
		},
		{ reason: "repeated step", groups: [["a", "b"], all, all] },
	])("rejects $reason", async ({ groups }) => {
		expect(await validate(groups)).toBeTypeOf("string");
	});
});
