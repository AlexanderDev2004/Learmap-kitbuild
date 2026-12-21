/**
 * Assign a study group to a production student (and their claimed whitelist
 * entry) without touching Drizzle's migration history.
 *
 * A study group decides which learner experience the student gets: experiment
 * builds the concept map (Kit-Build), control writes a summary. Students with
 * no group cannot start Kitbuilding.
 *
 *   audit    read-only preview of unassigned students and whitelist entries
 *   assign   set one student's group; dry run unless --apply is passed
 *
 * Examples:
 *   vpx tsx --env-file=.env.prod scripts/prod/study-group-assignment.ts audit
 *   vpx tsx --env-file=.env.prod scripts/prod/study-group-assignment.ts assign \
 *     --email 244206020005@kitbuild.mail --group experiment --apply
 *
 * Take a full backup first:
 *   vpx tsx --env-file=.env.prod scripts/prod/segmentation-migration.ts backup
 */
import { createClient, type InStatement } from "@libsql/client";

const databaseUrl = process.env.TURSO_DATABASE_URL;
if (!databaseUrl) {
	console.error("TURSO_DATABASE_URL is missing");
	process.exit(1);
}

const GROUP_VALUES = ["experiment", "control"] as const;
type StudyGroup = (typeof GROUP_VALUES)[number];

const command = process.argv[2] ?? "audit";
const apply = process.argv.includes("--apply");
const client = createClient({ url: databaseUrl, authToken: process.env.TURSO_AUTH_TOKEN });

type Row = Record<string, unknown>;

const rows = async (statement: InStatement | string): Promise<Row[]> =>
	(await client.execute(statement)).rows as Row[];

const flag = (name: string): string | undefined => {
	const index = process.argv.indexOf(name);
	return index >= 0 ? process.argv[index + 1] : undefined;
};

const endpoint = (() => {
	try {
		const url = new URL(databaseUrl);
		return `${url.protocol}//${url.host}`;
	} catch {
		return "(configured database)";
	}
})();

function assert(condition: unknown, message: string): asserts condition {
	if (!condition) throw new Error(message);
}

function parseGroup(value: string | undefined): StudyGroup {
	assert(value, "--group is required (experiment or control)");
	assert(
		(GROUP_VALUES as readonly string[]).includes(value),
		`Unknown study group: ${value}. Use experiment or control.`,
	);
	return value as StudyGroup;
}

async function audit() {
	const unassignedUsers = await rows(
		"select id, name, email, role from user where deleted_at is null and role = 'student' and study_group is null order by name",
	);
	const [whitelistCounts] = await rows(
		"select count(*) as total, sum(case when study_group is null then 1 else 0 end) as unassigned from whitelist_entries where deleted_at is null",
	);
	console.log(
		JSON.stringify(
			{
				database: endpoint,
				unassignedStudents: unassignedUsers,
				whitelist: {
					total: Number(whitelistCounts?.total ?? 0),
					unassigned: Number(whitelistCounts?.unassigned ?? 0),
				},
			},
			null,
			2,
		),
	);
}

async function plannedStatements(
	email: string,
	group: StudyGroup,
): Promise<{
	user: Row | undefined;
	whitelist: Row | undefined;
	statements: InStatement[];
}> {
	const userRows = await rows({
		sql: "select id, name, email, study_group, student_id from user where email = ? and deleted_at is null limit 1",
		args: [email],
	});
	const user = userRows[0];
	assert(user, `No live user found with email ${email}`);

	const whitelistRows = await rows({
		sql: "select id, student_id, name, study_group, claimed_user_id from whitelist_entries where deleted_at is null and claimed_user_id = ?",
		args: [String(user.id)],
	});
	const whitelist = whitelistRows[0];

	const statements: InStatement[] = [
		{
			sql: "update user set study_group = ?, updated_at = cast(unixepoch('subsecond') * 1000 as integer) where id = ?",
			args: [group, String(user.id)],
		},
	];
	if (whitelist) {
		statements.push({
			sql: "update whitelist_entries set study_group = ?, updated_at = cast(unixepoch('subsecond') * 1000 as integer) where id = ?",
			args: [group, String(whitelist.id)],
		});
	}

	return { user, whitelist, statements };
}

async function assign() {
	const email = flag("--email");
	const group = parseGroup(flag("--group"));
	assert(email, "--email is required");

	const plan = await plannedStatements(email, group);
	const preview = {
		database: endpoint,
		group,
		user: {
			id: plan.user?.id,
			name: plan.user?.name,
			email: plan.user?.email,
			from: plan.user?.study_group ?? null,
			to: group,
		},
		claimedWhitelistEntry: plan.whitelist
			? {
					id: plan.whitelist.id,
					studentId: plan.whitelist.student_id,
					from: plan.whitelist.study_group ?? null,
					to: group,
				}
			: null,
	};

	if (!apply) {
		console.log(JSON.stringify({ ...preview, dryRun: true }, null, 2));
		console.log("DRY RUN: no rows changed. Re-run with --apply.");
		return;
	}

	const transaction = await client.transaction("write");
	try {
		for (const statement of plan.statements) await transaction.execute(statement);
		await transaction.commit();
	} catch (error) {
		await transaction.rollback();
		throw error;
	}

	const [updatedUser] = await rows({
		sql: "select id, name, email, study_group from user where id = ?",
		args: [String(plan.user?.id)],
	});
	const updatedWhitelist = plan.whitelist
		? (
				await rows({
					sql: "select id, study_group from whitelist_entries where id = ?",
					args: [String(plan.whitelist.id)],
				})
			)[0]
		: null;

	const failures: string[] = [];
	if (updatedUser?.study_group !== group) {
		failures.push(`user.study_group is ${String(updatedUser?.study_group)}, expected ${group}`);
	}
	if (plan.whitelist && updatedWhitelist?.study_group !== group) {
		failures.push(
			`whitelist_entries.study_group is ${String(updatedWhitelist?.study_group)}, expected ${group}`,
		);
	}
	if (failures.length > 0) {
		for (const failure of failures) console.error(`FAIL: ${failure}`);
		throw new Error("Study group assignment verification failed");
	}

	console.log(JSON.stringify({ ...preview, applied: true, verified: true }, null, 2));
}

try {
	if (command === "audit") {
		await audit();
	} else if (command === "assign") {
		await assign();
	} else {
		throw new Error(`Unknown command: ${command}`);
	}
} catch (error) {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
} finally {
	client.close();
}
