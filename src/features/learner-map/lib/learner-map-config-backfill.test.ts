import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { createClient, type Client } from "@libsql/client";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";

// The migration records the treatment an in-flight attempt was already working
// through. Its SQL is the contract under test, so the test runs the real file.
const BACKFILL_MARKER =
	"-- Backfill: record the treatment an in-flight attempt already works through";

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
	if (!file) throw new Error("Learner-map configuration migration not found");
	const sql = readFileSync(path.join(dir, file), "utf8");
	const markerIndex = sql.indexOf(BACKFILL_MARKER);
	return {
		schema: toStatements(sql.slice(0, markerIndex)),
		backfillOnly: toStatements(sql.slice(markerIndex)),
	};
})();

async function createLegacyDatabase(): Promise<Client> {
	const client = createClient({ url: "file::memory:" });
	await client.execute(
		"CREATE TABLE `assignments` (`id` text PRIMARY KEY NOT NULL, `allowed_config_ids` text DEFAULT '[]' NOT NULL, `config_policy` text DEFAULT 'pinned' NOT NULL, `allow_full_map` integer DEFAULT true NOT NULL, `deleted_at` integer)",
	);
	await client.execute("CREATE TABLE `segment_configs` (`id` text PRIMARY KEY NOT NULL)");
	await client.execute(
		"CREATE TABLE `learner_maps` (`id` text PRIMARY KEY NOT NULL, `assignment_id` text NOT NULL, `created_at` integer DEFAULT 0 NOT NULL)",
	);
	return client;
}

async function seedLegacy(client: Client): Promise<void> {
	const assignment = (
		id: string,
		allowed: string,
		policy: "pinned" | "student-choice",
		full: 0 | 1,
		deletedAt: number | null = null,
	) =>
		client.execute({
			sql: "INSERT INTO `assignments` (`id`, `allowed_config_ids`, `config_policy`, `allow_full_map`, `deleted_at`) VALUES (?, ?, ?, ?, ?)",
			args: [id, allowed, policy, full, deletedAt],
		});
	const learnerMap = (id: string, assignmentId: string) =>
		client.execute({
			sql: "INSERT INTO `learner_maps` (`id`, `assignment_id`, `created_at`) VALUES (?, ?, 1700000000000)",
			args: [id, assignmentId],
		});

	await client.execute(
		"INSERT INTO `segment_configs` (`id`) VALUES ('cfg-paragraph'), ('cfg-depth')",
	);

	await assignment("a-pinned", '["cfg-paragraph"]', "pinned", 0);
	await assignment("a-full", "[]", "pinned", 1);
	await assignment("a-single", '["cfg-depth"]', "student-choice", 0);
	await assignment("a-choice", '["cfg-paragraph","cfg-depth"]', "student-choice", 1);
	await assignment("a-deleted", '["cfg-paragraph"]', "pinned", 0, 123);

	await learnerMap("lm-pinned", "a-pinned");
	await learnerMap("lm-full", "a-full");
	await learnerMap("lm-single", "a-single");
	await learnerMap("lm-choice", "a-choice");
	await learnerMap("lm-already", "a-pinned");
	await learnerMap("lm-deleted", "a-deleted");
}

const learnerMapRows = (client: Client) =>
	client
		.execute(
			"select `id`, `config_selection`, `segment_config_id`, `config_chosen_at` from `learner_maps` order by `id`",
		)
		.then((result) => result.rows);

describe("learner map configuration backfill", () => {
	let client: Client;

	beforeEach(async () => {
		client = await createLegacyDatabase();
		await seedLegacy(client);
		for (const statement of migration.schema) {
			await client.execute(statement);
		}
		// An attempt that already recorded a choice must be left alone.
		await client.execute(
			"UPDATE `learner_maps` SET `config_selection` = 'chosen', `segment_config_id` = 'cfg-depth' WHERE `id` = 'lm-already'",
		);
		for (const statement of migration.backfillOnly) {
			await client.execute(statement);
		}
	});

	afterEach(() => {
		client.close();
	});

	it("records the pinned configuration of an attempt", async () => {
		const rows = await learnerMapRows(client);
		expect(rows.find((row) => row.id === "lm-pinned")).toMatchObject({
			config_selection: "pinned",
			segment_config_id: "cfg-paragraph",
			config_chosen_at: 1700000000000,
		});
	});

	it("records Full for a pinned assignment without a configuration", async () => {
		const rows = await learnerMapRows(client);
		expect(rows.find((row) => row.id === "lm-full")).toMatchObject({
			config_selection: "full",
			segment_config_id: null,
		});
	});

	it("records the only option of a student-choice assignment", async () => {
		const rows = await learnerMapRows(client);
		expect(rows.find((row) => row.id === "lm-single")).toMatchObject({
			config_selection: "chosen",
			segment_config_id: "cfg-depth",
		});
	});

	it("leaves a real choice for the chooser to ask once", async () => {
		const rows = await learnerMapRows(client);
		expect(rows.find((row) => row.id === "lm-choice")).toMatchObject({
			config_selection: null,
			segment_config_id: null,
		});
	});

	it("keeps an attempt that already recorded its choice", async () => {
		const rows = await learnerMapRows(client);
		expect(rows.find((row) => row.id === "lm-already")).toMatchObject({
			config_selection: "chosen",
			segment_config_id: "cfg-depth",
			config_chosen_at: null,
		});
	});

	it("ignores assignments that were deleted", async () => {
		const rows = await learnerMapRows(client);
		expect(rows.find((row) => row.id === "lm-deleted")).toMatchObject({
			config_selection: null,
			segment_config_id: null,
		});
	});

	it("is idempotent: a second run changes nothing", async () => {
		const before = await learnerMapRows(client);
		for (const statement of migration.backfillOnly) {
			await client.execute(statement);
		}
		expect(await learnerMapRows(client)).toEqual(before);
	});
});
