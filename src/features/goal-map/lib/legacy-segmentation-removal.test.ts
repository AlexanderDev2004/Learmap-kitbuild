import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { createClient, type Client } from "@libsql/client";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";

// The contract migration drops the legacy columns. It must attach any live
// orphan segment to a configuration first, so historical segmentation survives.
const MIGRATION_MARKER = "-- Configurations are now the only segmentation source of truth";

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
		.find((name) => readFileSync(path.join(dir, name), "utf8").includes(MIGRATION_MARKER));
	if (!file) throw new Error("Legacy segmentation removal migration not found");
	return toStatements(readFileSync(path.join(dir, file), "utf8"));
})();

async function createLegacyDatabase(): Promise<Client> {
	const client = createClient({ url: "file::memory:" });
	await client.execute(
		"CREATE TABLE `assignments` (`id` text PRIMARY KEY NOT NULL, `goal_map_id` text NOT NULL, `segment_model` text DEFAULT 'both' NOT NULL)",
	);
	await client.execute(`CREATE TABLE \`segment_configs\` (
		\`id\` text PRIMARY KEY NOT NULL,
		\`goal_map_id\` text NOT NULL,
		\`name\` text NOT NULL,
		\`order_index\` integer DEFAULT 0 NOT NULL,
		\`created_at\` integer DEFAULT 0 NOT NULL,
		\`updated_at\` integer DEFAULT 0 NOT NULL,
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

describe("legacy segmentation removal", () => {
	let client: Client;

	beforeEach(async () => {
		client = await createLegacyDatabase();
		await client.execute(
			"INSERT INTO `segment_configs` (`id`, `goal_map_id`, `name`, `order_index`) VALUES ('cfg-existing', 'gm-1', 'Segmentasi Paragraf', 0)",
		);
		await client.execute(
			"INSERT INTO `map_segments` (`id`, `goal_map_id`, `config_id`, `type`) VALUES ('s-attached', 'gm-1', 'cfg-existing', 'paragraph')",
		);
		await client.execute(
			"INSERT INTO `map_segments` (`id`, `goal_map_id`, `config_id`, `type`) VALUES ('s-orphan', 'gm-2', NULL, 'depth-topic')",
		);
		await client.execute(
			"INSERT INTO `map_segments` (`id`, `goal_map_id`, `config_id`, `type`, `deleted_at`) VALUES ('s-deleted', 'gm-3', NULL, 'paragraph', 123)",
		);
		await client.execute(
			"INSERT INTO `assignments` (`id`, `goal_map_id`, `segment_model`) VALUES ('a-1', 'gm-1', 'paragraph')",
		);
		for (const statement of migration) {
			await client.execute(statement);
		}
	});

	afterEach(() => {
		client.close();
	});

	it("drops the legacy columns after attaching live orphan segments", async () => {
		const assignmentColumns = await client.execute("PRAGMA table_info(`assignments`)");
		expect(assignmentColumns.rows.map((row) => row.name)).not.toContain("segment_model");

		const segmentColumns = await client.execute("PRAGMA table_info(`map_segments`)");
		expect(segmentColumns.rows.map((row) => row.name)).not.toContain("type");

		const segments = await client.execute(
			"SELECT `id`, `config_id` FROM `map_segments` ORDER BY `id`",
		);
		const byId = new Map(segments.rows.map((row) => [row.id as string, row]));
		expect(byId.get("s-attached")?.config_id).toBe("cfg-existing");
		expect(byId.get("s-orphan")?.config_id).toBe("segcfg_gm-2_depth-topic");
		// Soft-deleted rows are not made visible again just to satisfy the drop.
		expect(byId.get("s-deleted")?.config_id).toBeNull();

		const configs = await client.execute(
			"SELECT `name` FROM `segment_configs` WHERE `goal_map_id` = 'gm-2'",
		);
		expect(configs.rows.map((row) => row.name)).toEqual(["Segmentasi Kedalaman"]);
	});
});
