/**
 * Adds the map_segments.rotation column introduced by migration 0017
 * (stored frame rotation). Production predates Drizzle's migration history, so
 * do NOT run `drizzle-kit migrate` or `drizzle-kit push` against it; this
 * script performs only the additive change the new Worker needs.
 *
 *   audit           read-only schema/count check
 *   expand          add rotation; dry run unless --apply
 *   verify          assert the column exists and the data is intact
 *
 * Run with the production environment:
 *   vpx tsx --env-file=.env.prod scripts/prod/segment-rotation-migration.ts audit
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
		"select count(*) as live, sum(case when rotation <> 0 then 1 else 0 end) as rotated from map_segments where deleted_at is null",
	);
	return {
		liveSegments: Number(row?.live ?? 0),
		rotatedSegments: Number(row?.rotated ?? 0),
	};
}

async function audit() {
	const columns = await columnNames("map_segments");
	const rotation = columns.has("rotation");
	console.log(
		JSON.stringify(
			{
				database: endpoint,
				rotationColumn: rotation,
				...(rotation ? await segmentCounts() : {}),
				next: rotation
					? "none; column already exists"
					: "run expand --apply (backup first with segmentation-migration.ts backup)",
			},
			null,
			2,
		),
	);
}

async function expand() {
	const columns = await columnNames("map_segments");
	if (columns.has("rotation")) {
		console.log("expand: map_segments.rotation already exists");
		await verify();
		return;
	}

	const statements: InStatement[] = [
		"ALTER TABLE `map_segments` ADD `rotation` real DEFAULT 0 NOT NULL",
	];
	if (!apply) {
		console.log(`DRY RUN: would add map_segments.rotation. Re-run with expand --apply.`);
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
	console.log("expand: added map_segments.rotation");
	await verify();
}

async function verify() {
	const columns = await columnNames("map_segments");
	if (!columns.has("rotation")) {
		throw new Error("map_segments.rotation is missing");
	}
	console.log(
		JSON.stringify(
			{
				ok: true,
				database: endpoint,
				rotationColumn: true,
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
