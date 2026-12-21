/**
 * One-off production migration for segment configurations.
 *
 * Production predates Drizzle's migration history and is normally managed with
 * `drizzle-kit push`. This script deliberately does the change in safe phases so
 * no existing segment is orphaned:
 *
 *   backup   write a logical JSON backup of every table
 *   audit    read-only preview of configurations and assignment offers
 *   expand   add tables/columns and backfill configurations (old app still works)
 *   verify   assert schema and data integrity
 *   contract drop map_segments.type after the new app has been smoke-tested
 *
 * `expand` and `contract` are dry runs unless `--apply` is passed.
 *
 * Run with production env:
 *   vpx tsx --env-file=.env.prod scripts/prod/segmentation-migration.ts audit
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { createClient, type InStatement } from "@libsql/client";

const databaseUrl = process.env.TURSO_DATABASE_URL;
if (!databaseUrl) {
	console.error("TURSO_DATABASE_URL is missing");
	process.exit(1);
}

const command = process.argv[2] ?? "audit";
const apply = process.argv.includes("--apply");
const outputFlag = process.argv.indexOf("--out");
const outputPath = outputFlag >= 0 ? process.argv[outputFlag + 1] : undefined;
const client = createClient({ url: databaseUrl, authToken: process.env.TURSO_AUTH_TOKEN });

type Row = Record<string, unknown>;

const CONFIG_NAMES = {
	paragraph: "Segmentasi Paragraf",
	"depth-topic": "Segmentasi Kedalaman",
} as const;
type LegacyType = keyof typeof CONFIG_NAMES;

type PlannedConfig = {
	id: string;
	goalMapId: string;
	name: string;
	type: LegacyType;
	orderIndex: number;
};

type PlannedOffer = {
	id: string;
	title: string;
	goalMapId: string;
	configIds: string[];
	policy: "pinned" | "student-choice";
	allowFullMap: boolean;
	reason: string;
};

const rows = async (statement: InStatement | string): Promise<Row[]> =>
	(await client.execute(statement)).rows as Row[];
const one = async (statement: InStatement | string): Promise<Row | null> =>
	(await rows(statement))[0] ?? null;
const tableNames = async (): Promise<Set<string>> =>
	new Set(
		(
			await rows(
				"select name from sqlite_master where type = 'table' and name not like 'sqlite_%'",
			)
		).map((row) => String(row.name)),
	);
const columnNames = async (table: string): Promise<Set<string>> =>
	new Set((await rows(`pragma table_info(\`${table}\`)`)).map((row) => String(row.name)));

function assert(condition: unknown, message: string): asserts condition {
	if (!condition) throw new Error(message);
}

async function loadPlan() {
	const tables = await tableNames();
	assert(tables.has("map_segments"), "map_segments table is missing");
	const segmentColumns = await columnNames("map_segments");
	assert(segmentColumns.has("type"), "map_segments.type is already gone; expand is not needed");

	const typeRows = await rows(
		"select goal_map_id as goalMapId, type, count(*) as n from map_segments where deleted_at is null group by goal_map_id, type order by goal_map_id, type",
	);
	const configs: PlannedConfig[] = typeRows.map((row) => {
		const type = String(row.type) as LegacyType;
		assert(type in CONFIG_NAMES, `Unknown legacy segment type: ${type}`);
		return {
			id: `segcfg_${String(row.goalMapId)}_${type}`,
			goalMapId: String(row.goalMapId),
			name: CONFIG_NAMES[type],
			type,
			orderIndex: type === "depth-topic" ? 1 : 0,
		};
	});
	const configsByMap = new Map<string, PlannedConfig[]>();
	for (const config of configs) {
		const list = configsByMap.get(config.goalMapId) ?? [];
		list.push(config);
		configsByMap.set(config.goalMapId, list);
	}
	for (const list of configsByMap.values()) list.sort((a, b) => a.orderIndex - b.orderIndex);

	const assignments = await rows(
		"select id, title, goal_map_id as goalMapId from assignments order by created_at",
	);
	const offers: PlannedOffer[] = assignments.map((assignment) => {
		const id = String(assignment.id);
		const title = String(assignment.title);
		const goalMapId = String(assignment.goalMapId);
		const options = configsByMap.get(goalMapId) ?? [];
		if (options.length === 0) {
			return {
				id,
				title,
				goalMapId,
				configIds: [],
				policy: "pinned",
				allowFullMap: true,
				reason: "no live segments: Full only",
			};
		}

		const lower = title.toLowerCase();
		const wantsBoth = lower.includes("dua model");
		const wantsDepth = lower.includes("depth") || lower.includes("kedalaman");
		const wantsParagraph = lower.includes("paragraf");
		const targetType: LegacyType | null =
			wantsParagraph && !wantsDepth
				? "paragraph"
				: wantsDepth && !wantsParagraph
					? "depth-topic"
					: null;
		const target =
			!wantsBoth && targetType
				? options.find((config) => config.type === targetType)
				: undefined;

		if (target) {
			return {
				id,
				title,
				goalMapId,
				configIds: [target.id],
				policy: "pinned",
				allowFullMap: false,
				reason: `title selects ${target.name}`,
			};
		}

		return {
			id,
			title,
			goalMapId,
			configIds: options.map((config) => config.id),
			policy: options.length === 1 ? "pinned" : "student-choice",
			allowFullMap: false,
			reason:
				options.length === 1 ? "single available design" : "all designs, student choice",
		};
	});

	return { tables, segmentColumns, configs, offers };
}

function printPlan(plan: Awaited<ReturnType<typeof loadPlan>>) {
	console.log(`configurations to create/attach: ${plan.configs.length}`);
	for (const config of plan.configs) {
		console.log(`  ${config.id}  ${config.name}`);
	}
	console.log(`assignments to map: ${plan.offers.length}`);
	for (const offer of plan.offers) {
		const target =
			offer.configIds.length === 0
				? "Full only"
				: offer.configIds
						.map((id) => plan.configs.find((config) => config.id === id)?.name ?? id)
						.join(", ");
		console.log(`  ${offer.title} -> ${target} (${offer.policy}, full=${offer.allowFullMap})`);
	}
}

async function buildExpandStatements(
	plan: Awaited<ReturnType<typeof loadPlan>>,
): Promise<InStatement[]> {
	const statements: InStatement[] = [];
	const { tables, segmentColumns } = plan;

	if (!tables.has("segment_configs")) {
		statements.push(`CREATE TABLE \`segment_configs\` (
			\`id\` text PRIMARY KEY NOT NULL,
			\`goal_map_id\` text NOT NULL,
			\`name\` text NOT NULL,
			\`order_index\` integer DEFAULT 0 NOT NULL,
			\`created_at\` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
			\`updated_at\` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
			\`deleted_at\` integer,
			FOREIGN KEY (\`goal_map_id\`) REFERENCES \`goal_maps\`(\`id\`) ON UPDATE no action ON DELETE cascade
		)`);
	}
	statements.push(
		"CREATE INDEX IF NOT EXISTS `segment_configs_goalMapId_idx` ON `segment_configs` (`goal_map_id`)",
	);
	const hadSegmentActivity = tables.has("segment_activity");
	if (!hadSegmentActivity) {
		statements.push(`CREATE TABLE \`segment_activity\` (
			\`id\` text PRIMARY KEY NOT NULL,
			\`assignment_id\` text NOT NULL,
			\`user_id\` text NOT NULL,
			\`segment_id\` text NOT NULL,
			\`attempt\` integer DEFAULT 1 NOT NULL,
			\`visits\` integer DEFAULT 0 NOT NULL,
			\`total_ms\` integer DEFAULT 0 NOT NULL,
			\`first_viewed_at\` integer NOT NULL,
			\`last_viewed_at\` integer NOT NULL,
			\`created_at\` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
			\`updated_at\` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
			\`deleted_at\` integer,
			FOREIGN KEY (\`assignment_id\`) REFERENCES \`assignments\`(\`id\`) ON UPDATE no action ON DELETE cascade,
			FOREIGN KEY (\`segment_id\`) REFERENCES \`map_segments\`(\`id\`) ON UPDATE no action ON DELETE cascade
		)`);
	} else {
		const segmentActivityColumns = await columnNames("segment_activity");
		if (!segmentActivityColumns.has("attempt")) {
			statements.push(
				"ALTER TABLE `segment_activity` ADD `attempt` integer DEFAULT 1 NOT NULL",
			);
		}
		statements.push("DROP INDEX IF EXISTS `segment_activity_assignment_user_segment_unique`");
	}
	statements.push(
		"CREATE INDEX IF NOT EXISTS `segment_activity_assignmentId_idx` ON `segment_activity` (`assignment_id`)",
		"CREATE UNIQUE INDEX IF NOT EXISTS `segment_activity_assignment_user_segment_attempt_unique` ON `segment_activity` (`assignment_id`,`user_id`,`segment_id`,`attempt`)",
	);

	const assignmentColumns = await columnNames("assignments");
	if (!assignmentColumns.has("allowed_config_ids")) {
		statements.push(
			"ALTER TABLE `assignments` ADD `allowed_config_ids` text DEFAULT '[]' NOT NULL",
		);
	}
	if (!assignmentColumns.has("config_policy")) {
		statements.push(
			"ALTER TABLE `assignments` ADD `config_policy` text DEFAULT 'pinned' NOT NULL",
		);
	}
	if (!assignmentColumns.has("allow_full_map")) {
		statements.push(
			"ALTER TABLE `assignments` ADD `allow_full_map` integer DEFAULT true NOT NULL",
		);
	}

	const learnerColumns = await columnNames("learner_maps");
	if (!learnerColumns.has("segment_config_id")) {
		statements.push(
			"ALTER TABLE `learner_maps` ADD `segment_config_id` text REFERENCES segment_configs(id)",
		);
	}
	if (!learnerColumns.has("config_selection")) {
		statements.push("ALTER TABLE `learner_maps` ADD `config_selection` text");
	}
	if (!learnerColumns.has("config_chosen_at")) {
		statements.push("ALTER TABLE `learner_maps` ADD `config_chosen_at` integer");
	}
	if (!segmentColumns.has("config_id")) {
		statements.push(
			"ALTER TABLE `map_segments` ADD `config_id` text REFERENCES segment_configs(id)",
		);
	}

	for (const config of plan.configs) {
		statements.push({
			sql: "INSERT OR IGNORE INTO segment_configs (id, goal_map_id, name, order_index) VALUES (?, ?, ?, ?)",
			args: [config.id, config.goalMapId, config.name, config.orderIndex],
		});
		statements.push({
			sql: "UPDATE map_segments SET config_id = ? WHERE goal_map_id = ? AND type = ? AND config_id IS NULL",
			args: [config.id, config.goalMapId, config.type],
		});
	}

	for (const offer of plan.offers) {
		statements.push({
			sql: "UPDATE assignments SET allowed_config_ids = ?, config_policy = ?, allow_full_map = ? WHERE id = ? AND allowed_config_ids = '[]' AND config_policy = 'pinned' AND allow_full_map = 1",
			args: [
				JSON.stringify(offer.configIds),
				offer.policy,
				offer.allowFullMap ? 1 : 0,
				offer.id,
			],
		});
		const singleConfig = offer.configIds.length === 1 && !offer.allowFullMap;
		if (offer.policy === "pinned" && singleConfig) {
			statements.push({
				sql: "UPDATE learner_maps SET segment_config_id = ?, config_selection = 'pinned', config_chosen_at = COALESCE(config_chosen_at, created_at) WHERE assignment_id = ? AND config_selection IS NULL AND segment_config_id IS NULL",
				args: [offer.configIds[0], offer.id],
			});
		} else if (offer.policy === "student-choice" && singleConfig) {
			statements.push({
				sql: "UPDATE learner_maps SET segment_config_id = ?, config_selection = 'chosen', config_chosen_at = COALESCE(config_chosen_at, created_at) WHERE assignment_id = ? AND config_selection IS NULL AND segment_config_id IS NULL",
				args: [offer.configIds[0], offer.id],
			});
		} else if (offer.configIds.length === 0 && offer.allowFullMap) {
			statements.push({
				sql: "UPDATE learner_maps SET segment_config_id = NULL, config_selection = 'full', config_chosen_at = COALESCE(config_chosen_at, created_at) WHERE assignment_id = ? AND config_selection IS NULL AND segment_config_id IS NULL",
				args: [offer.id],
			});
		}
	}
	return statements;
}

async function executeInTransaction(statements: InStatement[]) {
	const transaction = await client.transaction("write");
	try {
		for (const statement of statements) await transaction.execute(statement);
		await transaction.commit();
	} catch (error) {
		await transaction.rollback();
		throw error;
	}
}

async function verify() {
	const tables = await tableNames();
	const failures: string[] = [];
	const check = (condition: boolean, message: string) => {
		if (!condition) failures.push(message);
	};
	check(tables.has("segment_configs"), "segment_configs table is missing");
	check(tables.has("segment_activity"), "segment_activity table is missing");
	const assignmentColumns = await columnNames("assignments");
	check(assignmentColumns.has("allowed_config_ids"), "assignments.allowed_config_ids is missing");
	check(assignmentColumns.has("config_policy"), "assignments.config_policy is missing");
	check(assignmentColumns.has("allow_full_map"), "assignments.allow_full_map is missing");
	const learnerColumns = await columnNames("learner_maps");
	check(learnerColumns.has("segment_config_id"), "learner_maps.segment_config_id is missing");
	check(learnerColumns.has("config_selection"), "learner_maps.config_selection is missing");
	check(learnerColumns.has("config_chosen_at"), "learner_maps.config_chosen_at is missing");
	check(
		(await columnNames("map_segments")).has("config_id"),
		"map_segments.config_id is missing",
	);

	const missingConfig = await one(
		"select count(*) as n from map_segments where deleted_at is null and (config_id is null or not exists (select 1 from segment_configs c where c.id = map_segments.config_id))",
	);
	check(Number(missingConfig?.n ?? 0) === 0, "some live segments have no configuration");
	const foreignMap = await one(
		"select count(*) as n from map_segments s join segment_configs c on c.id = s.config_id where s.goal_map_id != c.goal_map_id and s.deleted_at is null",
	);
	check(
		Number(foreignMap?.n ?? 0) === 0,
		"a segment points at a configuration from another goal map",
	);
	const noTreatment = await one(
		"select count(*) as n from assignments where deleted_at is null and allow_full_map = 0 and json_array_length(allowed_config_ids) = 0",
	);
	check(
		Number(noTreatment?.n ?? 0) === 0,
		"an assignment offers neither a configuration nor Full",
	);
	const tooManyPinned = await one(
		"select count(*) as n from assignments where deleted_at is null and config_policy = 'pinned' and json_array_length(allowed_config_ids) > 1",
	);
	check(
		Number(tooManyPinned?.n ?? 0) === 0,
		"a pinned assignment offers more than one configuration",
	);
	const foreignOffer = await one(
		"select count(*) as n from assignments a, json_each(a.allowed_config_ids) j left join segment_configs c on c.id = j.value where a.deleted_at is null and (c.id is null or c.goal_map_id != a.goal_map_id)",
	);
	check(
		Number(foreignOffer?.n ?? 0) === 0,
		"an assignment offers a configuration from another goal map",
	);
	const foreignKeys = await rows("pragma foreign_key_check");
	check(foreignKeys.length === 0, `foreign key violations: ${foreignKeys.length}`);

	console.log(
		JSON.stringify({
			liveSegments: (
				await one("select count(*) as n from map_segments where deleted_at is null")
			)?.n,
			configs: (
				await one("select count(*) as n from segment_configs where deleted_at is null")
			)?.n,
			assignments: (
				await one("select count(*) as n from assignments where deleted_at is null")
			)?.n,
		}),
	);
	if (failures.length > 0) {
		for (const failure of failures) console.error(`FAIL: ${failure}`);
		throw new Error("Production migration verification failed");
	}
	console.log("verify: OK");
}

async function backup() {
	const stamp = new Date().toISOString().replace(/[:.]/g, "-");
	const relative = outputPath ?? `.amp/in/prod-backups/segmentation-${stamp}.json`;
	const destination = path.resolve(process.cwd(), relative);
	mkdirSync(path.dirname(destination), { recursive: true });

	const tables = await rows(
		"select name, sql from sqlite_master where type = 'table' and name not like 'sqlite_%' order by name",
	);
	const indexes = await rows(
		"select name, tbl_name as tableName, sql from sqlite_master where type = 'index' and sql is not null order by name",
	);
	const data: Record<string, Row[]> = {};
	for (const table of tables) {
		const name = String(table.name);
		data[name] = await rows(`select * from \`${name}\``);
	}
	writeFileSync(
		destination,
		JSON.stringify({ createdAt: new Date().toISOString(), tables, indexes, data }, null, 2),
	);
	console.log(`backup: ${destination}`);
	console.log(
		`rows: ${Object.entries(data)
			.map(([name, tableRows]) => `${name}=${tableRows.length}`)
			.join(", ")}`,
	);
}

async function contractPlan(): Promise<InStatement[]> {
	const columns = await columnNames("map_segments");
	return columns.has("type") ? ["ALTER TABLE `map_segments` DROP COLUMN `type`"] : [];
}

try {
	if (command === "audit") {
		const plan = await loadPlan();
		printPlan(plan);
		const statements = await buildExpandStatements(plan);
		console.log(`planned statements: ${statements.length} (dry run; use expand --apply)`);
	} else if (command === "backup") {
		await backup();
	} else if (command === "expand") {
		const plan = await loadPlan();
		printPlan(plan);
		const statements = await buildExpandStatements(plan);
		if (!apply) {
			console.log(`DRY RUN: ${statements.length} statements. Re-run with expand --apply.`);
		} else {
			await executeInTransaction(statements);
			console.log(`applied ${statements.length} statements`);
			await verify();
		}
	} else if (command === "verify") {
		await verify();
	} else if (command === "contract") {
		await verify();
		const statements = await contractPlan();
		if (statements.length === 0) {
			console.log("contract: map_segments.type is already gone");
		} else if (!apply) {
			console.log("DRY RUN: would drop map_segments.type. Re-run with contract --apply.");
		} else {
			await executeInTransaction(statements);
			console.log("contract: dropped map_segments.type");
			await verify();
		}
	} else {
		throw new Error(`Unknown command: ${command}`);
	}
} catch (error) {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
} finally {
	client.close();
}
