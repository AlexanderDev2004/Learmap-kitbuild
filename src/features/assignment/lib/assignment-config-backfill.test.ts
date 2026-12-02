import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { createClient, type Client } from "@libsql/client";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";

// The migration translates every assignment's legacy segmentation model into
// the configurations it offers. Its SQL is the contract under test, so the test
// runs the real file instead of a copy of the statements.
const BACKFILL_MARKER = "-- Backfill: translate the legacy segmentation model into an offer";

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
	if (!file) throw new Error("Assignment-configuration migration not found");
	const sql = readFileSync(path.join(dir, file), "utf8");
	return {
		schemaAndBackfill: toStatements(sql),
		backfillOnly: toStatements(sql.slice(sql.indexOf(BACKFILL_MARKER))),
	};
})();

async function createLegacyDatabase(): Promise<Client> {
	const client = createClient({ url: "file::memory:" });
	await client.execute(
		"CREATE TABLE `assignments` (`id` text PRIMARY KEY NOT NULL, `goal_map_id` text NOT NULL, `segment_model` text DEFAULT 'both' NOT NULL, `deleted_at` integer)",
	);
	await client.execute(`CREATE TABLE \`segment_configs\` (
		\`id\` text PRIMARY KEY NOT NULL,
		\`goal_map_id\` text NOT NULL,
		\`name\` text NOT NULL,
		\`order_index\` integer DEFAULT 0 NOT NULL,
		\`created_at\` integer DEFAULT 0 NOT NULL,
		\`deleted_at\` integer
	)`);
	await client.execute(`CREATE TABLE \`map_segments\` (
		\`id\` text PRIMARY KEY NOT NULL,
		\`goal_map_id\` text NOT NULL,
		\`config_id\` text,
		\`type\` text DEFAULT 'paragraph' NOT NULL,
		\`deleted_at\` integer
	)`);
	return client;
}

async function seedLegacy(client: Client): Promise<void> {
	const config = (
		id: string,
		goalMapId: string,
		name: string,
		orderIndex: number,
		deletedAt: number | null = null,
	) =>
		client.execute({
			sql: "INSERT INTO `segment_configs` (`id`, `goal_map_id`, `name`, `order_index`, `deleted_at`) VALUES (?, ?, ?, ?, ?)",
			args: [id, goalMapId, name, orderIndex, deletedAt],
		});
	const segment = (
		id: string,
		goalMapId: string,
		configId: string,
		type: "paragraph" | "depth-topic",
	) =>
		client.execute({
			sql: "INSERT INTO `map_segments` (`id`, `goal_map_id`, `config_id`, `type`) VALUES (?, ?, ?, ?)",
			args: [id, goalMapId, configId, type],
		});
	const assignment = (id: string, goalMapId: string, segmentModel: string) =>
		client.execute({
			sql: "INSERT INTO `assignments` (`id`, `goal_map_id`, `segment_model`) VALUES (?, ?, ?)",
			args: [id, goalMapId, segmentModel],
		});

	await config("segcfg_gm-1_paragraph", "gm-1", "Segmentasi Paragraf", 0);
	await config("segcfg_gm-1_depth-topic", "gm-1", "Segmentasi Kedalaman", 1);
	await config("cfg-gm-1-removed", "gm-1", "Dihapus", 2, 123);
	await segment("s1", "gm-1", "segcfg_gm-1_paragraph", "paragraph");
	await segment("s2", "gm-1", "segcfg_gm-1_depth-topic", "depth-topic");

	// A map whose configurations were adopted with random ids instead of the
	// deterministic backfill ids, as happens between the two deploys.
	await config("cfg-adopted", "gm-3", "Segmentasi Paragraf", 0);
	await segment("s3", "gm-3", "cfg-adopted", "paragraph");

	await assignment("a-paragraph", "gm-1", "paragraph");
	await assignment("a-depth", "gm-1", "depth-topic");
	await assignment("a-both", "gm-1", "both");
	await assignment("a-none", "gm-1", "none");
	await assignment("a-adopted", "gm-3", "paragraph");
	await assignment("a-empty-paragraph", "gm-2", "paragraph");
	await assignment("a-empty-both", "gm-2", "both");
}

const offerRows = (client: Client) =>
	client
		.execute(
			"select `id`, `allowed_config_ids`, `config_policy`, `allow_full_map` from `assignments` order by `id`",
		)
		.then((result) => result.rows);

describe("assignment configuration backfill", () => {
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

	it("pins the legacy model's configuration for paragraph and depth-topic", async () => {
		const rows = await offerRows(client);
		const byId = new Map(rows.map((row) => [row.id as string, row]));

		expect(byId.get("a-paragraph")).toMatchObject({
			allowed_config_ids: '["segcfg_gm-1_paragraph"]',
			config_policy: "pinned",
			allow_full_map: 0,
		});
		expect(byId.get("a-depth")).toMatchObject({
			allowed_config_ids: '["segcfg_gm-1_depth-topic"]',
			config_policy: "pinned",
			allow_full_map: 0,
		});
	});

	it("offers every configuration to the student for the legacy 'both' model", async () => {
		const rows = await offerRows(client);
		const both = rows.find((row) => row.id === "a-both");
		expect(both).toMatchObject({ config_policy: "student-choice", allow_full_map: 0 });
		expect(JSON.parse(both?.allowed_config_ids as string)).toEqual([
			"segcfg_gm-1_paragraph",
			"segcfg_gm-1_depth-topic",
		]);
	});

	it("keeps 'none' as Full only", async () => {
		const rows = await offerRows(client);
		expect(rows.find((row) => row.id === "a-none")).toMatchObject({
			allowed_config_ids: "[]",
			config_policy: "pinned",
			allow_full_map: 1,
		});
	});

	it("falls back to Full when the map has nothing to offer", async () => {
		const rows = await offerRows(client);
		const byId = new Map(rows.map((row) => [row.id as string, row]));

		expect(byId.get("a-empty-paragraph")).toMatchObject({
			allowed_config_ids: "[]",
			config_policy: "pinned",
			allow_full_map: 1,
		});
		expect(byId.get("a-empty-both")).toMatchObject({
			allowed_config_ids: "[]",
			config_policy: "student-choice",
			allow_full_map: 1,
		});
	});

	it("finds a configuration adopted before the backfill even without the derived id", async () => {
		const rows = await offerRows(client);
		expect(rows.find((row) => row.id === "a-adopted")).toMatchObject({
			allowed_config_ids: '["cfg-adopted"]',
			config_policy: "pinned",
			allow_full_map: 0,
		});
	});

	it("is idempotent: a second run changes nothing", async () => {
		const before = await offerRows(client);
		for (const statement of migration.backfillOnly) {
			await client.execute(statement);
		}
		expect(await offerRows(client)).toEqual(before);
	});
});
