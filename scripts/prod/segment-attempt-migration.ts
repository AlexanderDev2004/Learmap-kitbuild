/**
 * Adds `segment_activity.attempt` and the per-attempt unique index introduced
 * by migration 0020, so each attempt keeps its own compliance/timing rows.
 *
 * Production predates Drizzle's migration history, so do NOT run
 * `drizzle-kit migrate` or `drizzle-kit push` against it. This script is safe
 * even after `segmentation-migration.ts contract --apply` dropped
 * `map_segments.type` (which makes that older script stop early).
 *
 *   audit           read-only schema/count check
 *   expand          add attempt and swap the unique index; dry run unless --apply
 *   verify          assert the column and indexes are in place
 *
 * Run with the production environment:
 *   vpx tsx --env-file=.env.prod scripts/prod/segment-attempt-migration.ts audit
 */
import { createClient, type InStatement } from "@libsql/client";

const databaseUrl = process.env.TURSO_DATABASE_URL;
if (!databaseUrl) {
	console.error("TURSO_DATABASE_URL is missing");
	process.exit(1);
}

const command = process.argv[2] ?? "audit";
const apply = process.argv.includes("--apply");
const client = createClient({ url: databaseUrl, authToken: process.env.TURSO_AUTH_TOKEN });

const endpoint = (() => {
	try {
		const url = new URL(databaseUrl);
		return `${url.protocol}//${url.host}`;
	} catch {
		return "(configured database)";
	}
})();

const OLD_INDEX = "segment_activity_assignment_user_segment_unique";
const NEW_INDEX = "segment_activity_assignment_user_segment_attempt_unique";

type Row = Record<string, unknown>;

const rows = async (statement: InStatement | string): Promise<Row[]> =>
	(await client.execute(statement)).rows as Row[];

async function columnInfo(table: string) {
	return new Map(
		(await rows(`pragma table_info(\`${table}\`)`)).map((row) => [
			String(row.name),
			{ notnull: Number(row.notnull), defaultValue: row.dflt_value },
		]),
	);
}

async function tableNames(): Promise<Set<string>> {
	return new Set(
		(
			await rows(
				"select name from sqlite_master where type = 'table' and name not like 'sqlite_%'",
			)
		).map((row) => String(row.name)),
	);
}

async function indexNames(table: string): Promise<Set<string>> {
	return new Set(
		(
			await rows(
				`select name from sqlite_master where type = 'index' and tbl_name = '${table}'`,
			)
		).map((row) => String(row.name)),
	);
}

async function activityCounts() {
	const [row] = await rows(
		"select count(*) as total, count(distinct attempt) as attempts from segment_activity",
	);
	return {
		segmentActivityRows: Number(row?.total ?? 0),
		distinctAttempts: Number(row?.attempts ?? 0),
	};
}

async function audit() {
	const tables = await tableNames();
	if (!tables.has("segment_activity")) {
		throw new Error(
			"segment_activity table is missing; run segmentation-migration.ts expand --apply first",
		);
	}
	const columns = await columnInfo("segment_activity");
	const hasAttempt = columns.has("attempt");
	const indexes = await indexNames("segment_activity");
	const hasOldIndex = indexes.has(OLD_INDEX);
	const hasNewIndex = indexes.has(NEW_INDEX);
	console.log(
		JSON.stringify(
			{
				database: endpoint,
				attemptColumn: hasAttempt,
				oldUniqueIndex: hasOldIndex,
				newUniqueIndex: hasNewIndex,
				...(hasAttempt ? await activityCounts() : {}),
				next:
					hasAttempt && !hasOldIndex && hasNewIndex
						? "none; migration 0020 is already applied"
						: "run expand --apply (backup first with segmentation-migration.ts backup)",
			},
			null,
			2,
		),
	);
}

async function expand() {
	const tables = await tableNames();
	if (!tables.has("segment_activity")) {
		throw new Error(
			"segment_activity table is missing; run segmentation-migration.ts expand --apply first",
		);
	}
	const columns = await columnInfo("segment_activity");
	const indexes = await indexNames("segment_activity");
	const statements: InStatement[] = [];

	if (!columns.has("attempt")) {
		statements.push("ALTER TABLE `segment_activity` ADD `attempt` integer DEFAULT 1 NOT NULL");
	}
	if (indexes.has(OLD_INDEX)) {
		statements.push(`DROP INDEX \`${OLD_INDEX}\``);
	}
	if (!indexes.has(NEW_INDEX)) {
		statements.push(
			`CREATE UNIQUE INDEX \`${NEW_INDEX}\` ON \`segment_activity\` (\`assignment_id\`,\`user_id\`,\`segment_id\`,\`attempt\`)`,
		);
	}

	if (statements.length === 0) {
		console.log("expand: migration 0020 is already applied");
		await verify();
		return;
	}

	if (!apply) {
		console.log(
			`DRY RUN: would apply ${statements.length} statement(s) for migration 0020. Re-run with expand --apply.`,
		);
		for (const statement of statements) {
			console.log(`  ${typeof statement === "string" ? statement : statement.sql}`);
		}
		return;
	}

	const transaction = await client.transaction("write");
	try {
		for (const statement of statements) await transaction.execute(statement);
		await transaction.commit();
	} catch (error) {
		await transaction.rollback();
		throw error;
	}
	console.log("expand: added segment_activity.attempt and per-attempt unique index");
	await verify();
}

async function verify() {
	const tables = await tableNames();
	if (!tables.has("segment_activity")) {
		throw new Error("segment_activity table is missing");
	}
	const columns = await columnInfo("segment_activity");
	const attempt = columns.get("attempt");
	if (!attempt) {
		throw new Error("segment_activity.attempt is missing");
	}
	if (attempt.notnull !== 1) {
		throw new Error("segment_activity.attempt must be NOT NULL");
	}
	const indexes = await indexNames("segment_activity");
	if (indexes.has(OLD_INDEX)) {
		throw new Error(`${OLD_INDEX} still exists and would block repeat attempts`);
	}
	if (!indexes.has(NEW_INDEX)) {
		throw new Error(`${NEW_INDEX} is missing`);
	}
	console.log(
		JSON.stringify(
			{
				ok: true,
				database: endpoint,
				attemptColumn: true,
				oldUniqueIndex: false,
				newUniqueIndex: true,
				...(await activityCounts()),
			},
			null,
			2,
		),
	);
}

try {
	if (command === "audit") {
		await audit();
	} else if (command === "expand") {
		await expand();
	} else if (command === "verify") {
		await verify();
	} else {
		throw new Error(`Unknown command: ${command}`);
	}
} catch (error) {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
} finally {
	client.close();
}
