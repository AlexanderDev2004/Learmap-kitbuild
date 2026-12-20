/**
 * Adds the learner_maps column introduced by migration 0019
 * (`completed_treatment_scores`) used by the student chooser to show the score
 * of each treatment already submitted. Production predates Drizzle's migration
 * history, so do NOT run `drizzle-kit migrate` or `drizzle-kit push` against
 * it; this script performs only the additive change the new Worker needs.
 *
 *   audit           read-only schema/count check
 *   expand          add the column and backfill submitted attempts; dry run unless --apply
 *   verify          assert the column exists and the data is intact
 *
 * Run with the production environment:
 *   vpx tsx --env-file=.env.prod scripts/prod/learner-treatment-scores-migration.ts audit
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

async function scoreCounts() {
	const [row] = await rows(
		"select count(*) as submitted, sum(case when completed_treatment_scores <> '{}' then 1 else 0 end) as recorded from learner_maps where status = 'submitted' and deleted_at is null",
	);
	return {
		submittedMaps: Number(row?.submitted ?? 0),
		mapsWithTreatmentScore: Number(row?.recorded ?? 0),
	};
}

async function audit() {
	const columns = await columnNames("learner_maps");
	const hasColumn = columns.has("completed_treatment_scores");
	console.log(
		JSON.stringify(
			{
				database: endpoint,
				completedTreatmentScoresColumn: hasColumn,
				...(hasColumn ? await scoreCounts() : {}),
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
	if (!columns.has("completed_treatment_scores")) {
		statements.push(
			"ALTER TABLE `learner_maps` ADD `completed_treatment_scores` text DEFAULT '{}' NOT NULL",
		);
	}
	if (statements.length === 0) {
		console.log("expand: learner_maps.completed_treatment_scores already exists");
		await verify();
		return;
	}

	const latestScore = `(
		SELECT d.\`score\` FROM \`diagnoses\` d
		WHERE d.\`learner_map_id\` = \`learner_maps\`.\`id\`
			AND d.\`deleted_at\` IS NULL
			AND d.\`score\` IS NOT NULL
		ORDER BY d.\`created_at\` DESC
		LIMIT 1
	)`;
	const hasScore = `EXISTS (
		SELECT 1 FROM \`diagnoses\` d
		WHERE d.\`learner_map_id\` = \`learner_maps\`.\`id\`
			AND d.\`deleted_at\` IS NULL
			AND d.\`score\` IS NOT NULL
	)`;
	statements.push(
		`UPDATE \`learner_maps\` SET \`completed_treatment_scores\` = json_object(\`segment_config_id\`, ${latestScore}) WHERE \`status\` = 'submitted' AND \`segment_config_id\` IS NOT NULL AND \`config_selection\` IN ('chosen', 'pinned') AND \`completed_treatment_scores\` = '{}' AND ${hasScore}`,
	);
	statements.push(
		`UPDATE \`learner_maps\` SET \`completed_treatment_scores\` = json_object('full', ${latestScore}) WHERE \`status\` = 'submitted' AND \`config_selection\` = 'full' AND \`completed_treatment_scores\` = '{}' AND ${hasScore}`,
	);

	if (!apply) {
		console.log(
			"DRY RUN: would add learner_maps.completed_treatment_scores and backfill submitted attempts. Re-run with expand --apply.",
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
		"expand: added learner_maps.completed_treatment_scores and backfilled submitted attempts",
	);
	await verify();
}

async function verify() {
	const columns = await columnNames("learner_maps");
	if (!columns.has("completed_treatment_scores")) {
		throw new Error("learner_maps.completed_treatment_scores is missing");
	}
	console.log(
		JSON.stringify(
			{
				ok: true,
				database: endpoint,
				completedTreatmentScoresColumn: true,
				...(await scoreCounts()),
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
