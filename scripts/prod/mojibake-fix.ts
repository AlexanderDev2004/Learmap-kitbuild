/**
 * Detect and repair UTF-8 text that was decoded as Windows-1252 (mojibake such
 * as `â€“` for an en dash or `â€”` for an em dash) in production text columns.
 *
 *   audit    list every text value that contains mojibake (read-only)
 *   fix      preview the repaired values; only updates with --apply
 *
 * Examples:
 *   vpx tsx --env-file=.env.prod scripts/prod/mojibake-fix.ts audit
 *   vpx tsx --env-file=.env.prod scripts/prod/mojibake-fix.ts fix
 *   vpx tsx --env-file=.env.prod scripts/prod/mojibake-fix.ts fix --apply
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

const quoteIdentifier = (name: string) => `"${name.replaceAll('"', '""')}"`;

// CP1252 maps these code points back to the bytes 0x80-0x9F.
const CP1252_BYTES = new Map<string, number>([
	["€", 0x80],
	["‚", 0x82],
	["ƒ", 0x83],
	["„", 0x84],
	["…", 0x85],
	["†", 0x86],
	["‡", 0x87],
	["ˆ", 0x88],
	["‰", 0x89],
	["Š", 0x8a],
	["‹", 0x8b],
	["Œ", 0x8c],
	["Ž", 0x8e],
	["‘", 0x91],
	["’", 0x92],
	["“", 0x93],
	["”", 0x94],
	["•", 0x95],
	["–", 0x96],
	["—", 0x97],
	["˜", 0x98],
	["™", 0x99],
	["š", 0x9a],
	["›", 0x9b],
	["œ", 0x9c],
	["ž", 0x9e],
	["Ÿ", 0x9f],
]);

// A lead byte decoded as a Windows-1252 character is the signature of UTF-8
// text read as CP1252: `â€“`, `â†’`, `ðŸ…`, `Ã©`, and so on.
const MOJIBAKE_PATTERN = /[ÃÂâðÅÆÐ]/;

function cp1252Byte(char: string): number | null {
	const codePoint = char.codePointAt(0);
	if (codePoint === undefined) return null;
	if (codePoint <= 0xff) return codePoint;
	return CP1252_BYTES.get(char) ?? null;
}

function repairRun(run: string): string {
	const bytes: number[] = [];
	for (const char of run) {
		const byte = cp1252Byte(char);
		if (byte === null) return run;
		bytes.push(byte);
	}
	try {
		return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bytes));
	} catch {
		return run;
	}
}

export function repairMojibake(value: string): string {
	if (!MOJIBAKE_PATTERN.test(value)) return value;
	return value.replace(/[^\x00-\x7f]+/g, (run) =>
		MOJIBAKE_PATTERN.test(run) ? repairRun(run) : run,
	);
}

type Change = {
	table: string;
	column: string;
	rowid: number;
	before: string;
	after: string;
};

async function scan(): Promise<Change[]> {
	const tables = await rows(
		"select name from sqlite_master where type = 'table' and name not like 'sqlite_%' and name not like '__drizzle%'",
	);
	const changes: Change[] = [];
	for (const tableRow of tables) {
		const table = String(tableRow.name);
		const columns = await rows(`pragma table_info(${quoteIdentifier(table)})`);
		const textColumns = columns
			.map((column) => ({
				name: String(column.name),
				type: String(column.type ?? ""),
			}))
			.filter((column) => /text|char|clob/i.test(column.type));
		if (textColumns.length === 0) continue;
		const selectColumns = [
			"rowid",
			...textColumns.map((column) => quoteIdentifier(column.name)),
		].join(", ");
		const dataRows = await rows(`select ${selectColumns} from ${quoteIdentifier(table)}`);
		for (const dataRow of dataRows) {
			for (const column of textColumns) {
				const value = dataRow[column.name];
				if (typeof value !== "string") continue;
				const repaired = repairMojibake(value);
				if (repaired === value) continue;
				changes.push({
					table,
					column: column.name,
					rowid: Number(dataRow.rowid),
					before: value,
					after: repaired,
				});
			}
		}
	}
	return changes;
}

async function report(changes: Change[], applied: boolean) {
	console.log(
		JSON.stringify(
			{
				database: endpoint,
				changes: changes.length,
				applied,
				items: changes.map(({ table, column, rowid, before, after }) => ({
					table,
					column,
					rowid,
					before,
					after,
				})),
			},
			null,
			2,
		),
	);
}

async function audit() {
	await report(await scan(), false);
}

async function fix() {
	const changes = await scan();
	if (!apply) {
		await report(changes, false);
		console.log("DRY RUN: no rows changed. Re-run with --apply.");
		return;
	}
	if (changes.length > 0) {
		const transaction = await client.transaction("write");
		try {
			for (const change of changes) {
				await transaction.execute({
					sql: `update ${quoteIdentifier(change.table)} set ${quoteIdentifier(change.column)} = ? where rowid = ?`,
					args: [change.after, change.rowid],
				});
			}
			await transaction.commit();
		} catch (error) {
			await transaction.rollback();
			throw error;
		}
	}
	const remaining = await scan();
	if (remaining.length > 0) {
		await report(remaining, false);
		throw new Error(`Mojibake repair verification failed: ${remaining.length} row(s) remain`);
	}
	await report(changes, true);
}

try {
	if (command === "audit") {
		await audit();
	} else if (command === "fix") {
		await fix();
	} else {
		throw new Error(`Unknown command: ${command}`);
	}
} catch (error) {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
} finally {
	client.close();
}
