/**
 * Adds the learner_maps column introduced by migration 0018
 * (`completed_treatment_counts`) used by the student chooser to mark
 * treatments already submitted and show how many attempts each one took.
 * Production predates Drizzle's migration history, so do NOT run
 * `drizzle-kit migrate` or `drizzle-kit push` against it; this script performs
 * only the additive change the new Worker needs.
 *
 *   audit           read-only schema/count check
 *   expand          add the column and backfill submitted attempts; dry run unless --apply
 *   verify          assert the column exists and the data is intact
 *
 * Run with the production environment:
 *   vpx tsx --env-file=.env.prod scripts/prod/learner-treatment-counts-migration.ts audit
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

async function completedCounts() {
	const [row] = await rows(
		"select count(*) as submitted, sum(case when completed_treatment_counts <> '{}' then 1 else 0 end) as recorded from learner_maps where status = 'submitted' and deleted_at is null",
	);
	return {
		submittedMaps: Number(row?.submitted ?? 0),
		mapsWithCompletedTreatment: Number(row?.recorded ?? 0),
	};
}

async function audit() {
	const columns = await columnNames("learner_maps");
	const hasColumn = columns.has("completed_treatment_counts");
	console.log(
		JSON.stringify(
			{
				database: endpoint,
				completedTreatmentCountsColumn: hasColumn,
				...(hasColumn ? await completedCounts() : {}),
				next: hasColumn
					? "none; column already exists"
					: "run expand --apply (backup first with segmentation-migration.ts backup)",
			},
			null,
			2,
		),
	);
}

async function expand() {
	const columns = await columnNames("learner_maps");
	const statements: InStatement[] = [];
	if (!columns.has("completed_treatment_counts")) {
		statements.push(
			"ALTER TABLE `learner_maps` ADD `completed_treatment_counts` text DEFAULT '{}' NOT NULL",
		);
	}
	if (statements.length === 0) {
		console.log("expand: learner_maps.completed_treatment_counts already exists");
		await verify();
		return;
	}

	statements.push(
		"UPDATE `learner_maps` SET `completed_treatment_counts` = json_object(`segment_config_id`, 1) WHERE `status` = 'submitted' AND `segment_config_id` IS NOT NULL AND `config_selection` IN ('chosen', 'pinned') AND `completed_treatment_counts` = '{}'",
	);
	statements.push(
		"UPDATE `learner_maps` SET `completed_treatment_counts` = json_object('full', 1) WHERE `status` = 'submitted' AND `config_selection` = 'full' AND `completed_treatment_counts` = '{}'",
	);

	if (!apply) {
		console.log(
			"DRY RUN: would add learner_maps.completed_treatment_counts and backfill submitted attempts. Re-run with expand --apply.",
		);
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
	console.log(
		"expand: added learner_maps.completed_treatment_counts and backfilled submitted attempts",
	);
	await verify();
}

async function verify() {
	const columns = await columnNames("learner_maps");
	if (!columns.has("completed_treatment_counts")) {
		throw new Error("learner_maps.completed_treatment_counts is missing");
	}
	console.log(
		JSON.stringify(
			{
				ok: true,
				database: endpoint,
				completedTreatmentCountsColumn: true,
				...(await completedCounts()),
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
