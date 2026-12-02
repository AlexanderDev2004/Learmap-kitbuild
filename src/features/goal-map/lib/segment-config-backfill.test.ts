import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { createClient, type Client } from "@libsql/client";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";

// The migration promotes the two legacy segment models to configurations. Its
// SQL is the contract under test, so the test runs the real file instead of a
// copy of the statements.
const BACKFILL_MARKER = "-- Backfill: one configuration per (Goal Map, legacy segment type)";

function toStatements(sql: string): string[] {
	return sql
		.split("--> statement-breakpoint")
		.map((statement) => statement.trim())
		.filter((statement) => statement.length > 0);
}

const migration = (() => {
	const dir = path.join(process.cwd(), "drizzle");
	const file = readdirSync(dir)
		.filter((name) => name.endsWith(".sql"))
		.find((name) => readFileSync(path.join(dir, name), "utf8").includes(BACKFILL_MARKER));
	if (!file) throw new Error("Segment-configuration migration not found");
	const sql = readFileSync(path.join(dir, file), "utf8");
	return {
		schemaAndBackfill: toStatements(sql),
		backfillOnly: toStatements(sql.slice(sql.indexOf(BACKFILL_MARKER))),
	};
})();

async function createLegacyDatabase(): Promise<Client> {
	const client = createClient({ url: "file::memory:" });
	await client.execute("CREATE TABLE `goal_maps` (`id` text PRIMARY KEY NOT NULL)");
	await client.execute(`CREATE TABLE \`map_segments\` (
		\`id\` text PRIMARY KEY NOT NULL,
		\`goal_map_id\` text NOT NULL,
		\`name\` text NOT NULL,
		\`type\` text DEFAULT 'paragraph' NOT NULL,
		\`order_index\` integer DEFAULT 0 NOT NULL,
		\`node_ids\` text DEFAULT '[]' NOT NULL,
		\`frame_bounds\` text,
		\`created_at\` integer DEFAULT 0 NOT NULL,
		\`updated_at\` integer DEFAULT 0 NOT NULL,
		\`deleted_at\` integer
	)`);
	return client;
}

async function seedLegacy(client: Client): Promise<void> {
	await client.execute("INSERT INTO `goal_maps` (`id`) VALUES ('gm-1'), ('gm-2'), ('gm-3')");
	const insert = (
		id: string,
		goalMapId: string,
		name: string,
		type: "paragraph" | "depth-topic",
		orderIndex: number,
		nodeIds: string,
		frameBounds: string | null = null,
		deletedAt: number | null = null,
	) =>
		client.execute({
			sql: "INSERT INTO `map_segments` (`id`, `goal_map_id`, `name`, `type`, `order_index`, `node_ids`, `frame_bounds`, `deleted_at`) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
			args: [id, goalMapId, name, type, orderIndex, nodeIds, frameBounds, deletedAt],
		});

	await insert("s1", "gm-1", "P1", "paragraph", 0, '["a"]');
	await insert("s2", "gm-1", "P2", "paragraph", 1, '["b"]', '{"x":1}');
	await insert("s3", "gm-1", "D1", "depth-topic", 2, '["c"]');
	await insert("s4", "gm-1", "Removed", "paragraph", 3, '["d"]', null, 123);
	await insert("s5", "gm-2", "P3", "paragraph", 0, '["e"]');
}

const configRows = (client: Client) =>
	client
		.execute(
			"select `goal_map_id`, `name`, `order_index` from `segment_configs` order by `goal_map_id`, `order_index`",
		)
		.then((result) => result.rows);

const attachmentRows = (client: Client) =>
	client
		.execute(
			"select s.`id`, c.`name` from `map_segments` s join `segment_configs` c on c.`id` = s.`config_id` order by s.`id`",
		)
		.then((result) => result.rows);

describe("segment configuration backfill", () => {
	let client: Client;

	beforeEach(async () => {
		client = await createLegacyDatabase();
		await seedLegacy(client);
		for (const statement of migration.schemaAndBackfill) {
			await client.execute(statement);
		}
	});

	afterEach(() => {
		client.close();
	});

	it("creates one configuration per legacy model and attaches its segments", async () => {
		expect(await configRows(client)).toEqual([
			{ goal_map_id: "gm-1", name: "Segmentasi Paragraf", order_index: 0 },
			{ goal_map_id: "gm-1", name: "Segmentasi Kedalaman", order_index: 1 },
			{ goal_map_id: "gm-2", name: "Segmentasi Paragraf", order_index: 0 },
		]);

		expect(await attachmentRows(client)).toEqual([
			{ id: "s1", name: "Segmentasi Paragraf" },
			{ id: "s2", name: "Segmentasi Paragraf" },
			{ id: "s3", name: "Segmentasi Kedalaman" },
			{ id: "s4", name: "Segmentasi Paragraf" },
			{ id: "s5", name: "Segmentasi Paragraf" },
		]);
	});

	it("leaves a map without segments without configurations", async () => {
		const result = await client.execute(
			"select count(*) as n from `segment_configs` where `goal_map_id` = 'gm-3'",
		);
		expect(Number(result.rows[0]?.n)).toBe(0);
	});

	it("keeps every segment's name, order and payload", async () => {
		const result = await client.execute(
			"select `name`, `order_index`, `node_ids`, `frame_bounds` from `map_segments` where `id` = 's2'",
		);
		expect(result.rows[0]).toEqual({
			name: "P2",
			order_index: 1,
			node_ids: '["b"]',
			frame_bounds: '{"x":1}',
		});
	});

	it("is idempotent: a second run changes nothing", async () => {
		const configsBefore = await configRows(client);
		const attachmentsBefore = await attachmentRows(client);

		for (const statement of migration.backfillOnly) {
			await client.execute(statement);
		}

		expect(await configRows(client)).toEqual(configsBefore);
		expect(await attachmentRows(client)).toEqual(attachmentsBefore);
	});
});
