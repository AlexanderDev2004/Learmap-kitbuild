/**
 * Adds the additive map_segments columns introduced by migrations 0015
 * (`parent_id`, nested segments) and 0016 (`locked`, per-segment frame lock).
 * Production predates Drizzle's migration history, so do NOT run
 * `drizzle-kit migrate` or `drizzle-kit push` against it; this script performs
 * only the additive changes the new Worker needs.
 *
 *   audit           read-only schema/count check
 *   expand          add missing columns; dry run unless --apply
 *   verify          assert both columns exist and the data is intact
 *
 * Run with the production environment:
 *   vpx tsx --env-file=.env.prod scripts/prod/segment-tree-lock-migration.ts audit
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

type Row = Record<string, unknown>;

const rows = async (statement: InStatement | string): Promise<Row[]> =>
	(await client.execute(statement)).rows as Row[];

async function columnNames(table: string): Promise<Set<string>> {
	return new Set((await rows(`pragma table_info(\`${table}\`)`)).map((row) => String(row.name)));
}

async function segmentCounts() {
	const [row] = await rows(
		"select count(*) as live, sum(case when parent_id is not null then 1 else 0 end) as nested, sum(case when locked = 1 then 1 else 0 end) as locked from map_segments where deleted_at is null",
	);
	return {
		liveSegments: Number(row?.live ?? 0),
		nestedSegments: Number(row?.nested ?? 0),
		lockedSegments: Number(row?.locked ?? 0),
	};
}

async function audit() {
	const columns = await columnNames("map_segments");
	const parentId = columns.has("parent_id");
	const locked = columns.has("locked");
	console.log(
		JSON.stringify(
			{
				database: endpoint,
				parentIdColumn: parentId,
				lockedColumn: locked,
				...(parentId && locked ? await segmentCounts() : {}),
				next:
					parentId && locked
						? "none; columns already exist"
						: "run expand --apply (backup first with segmentation-migration.ts backup)",
			},
			null,
			2,
		),
	);
}

async function expand() {
	const columns = await columnNames("map_segments");
	const statements: InStatement[] = [];
	const missing: string[] = [];
	if (!columns.has("parent_id")) {
		statements.push(
			"ALTER TABLE `map_segments` ADD `parent_id` text REFERENCES map_segments(id)",
		);
		missing.push("map_segments.parent_id");
	}
	if (!columns.has("locked")) {
		statements.push("ALTER TABLE `map_segments` ADD `locked` integer DEFAULT false NOT NULL");
		missing.push("map_segments.locked");
	}
	if (statements.length === 0) {
		console.log("expand: map_segments.parent_id and map_segments.locked already exist");
		await verify();
		return;
	}

	if (!apply) {
		console.log(`DRY RUN: would add ${missing.join(" and ")}. Re-run with expand --apply.`);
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
	console.log(`expand: added ${missing.join(" and ")}`);
	await verify();
}

async function verify() {
	const columns = await columnNames("map_segments");
	if (!columns.has("parent_id")) {
		throw new Error("map_segments.parent_id is missing");
	}
	if (!columns.has("locked")) {
		throw new Error("map_segments.locked is missing");
	}
	console.log(
		JSON.stringify(
			{
				ok: true,
				database: endpoint,
				parentIdColumn: true,
				lockedColumn: true,
				...(await segmentCounts()),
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
