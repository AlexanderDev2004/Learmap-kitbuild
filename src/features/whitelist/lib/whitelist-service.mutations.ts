import { and, eq, isNull } from "drizzle-orm";
import { Effect, Schema } from "effect";
import Papa from "papaparse";

import { normalizeStudentId } from "@/lib/student-id-auth";
import { randomString } from "@/lib/utils";
import { Database } from "@/server/db/client";
import { whitelistEntries } from "@/server/db/schema/auth-schema";

import {
	getWhitelistEntryByStudentId,
	listUnregisteredWhitelistEntries,
} from "./whitelist-service.queries";
import {
	UpdateWhitelistStudyGroupInput,
	WhitelistAlreadyClaimedError,
	WhitelistEntryNotFoundError,
	WhitelistImportFailedError,
	type WhitelistImportResult,
	WhitelistCsvRow,
} from "./whitelist-service.shared";

function readRowValue(row: Record<string, unknown>, keys: string[]) {
	for (const key of keys) {
		const value = row[key];
		if (typeof value === "string" && value.trim()) return value.trim();
	}

	return "";
}

// Shared with tests: Excel in Indonesian locale saves CSV with ";"
// separators, most other locales with ","; empty delimiter = Papa
// auto-detects, so both import correctly.
export const whitelistCsvParseOptions = {
	header: true,
	skipEmptyLines: true,
	delimiter: "",
	transformHeader: (header: string) => header.trim().toLowerCase().replace(/\s+/g, ""),
} satisfies Papa.ParseConfig;

/**
 * Fields a CSV row writes to an existing whitelist entry. An empty Group cell
 * is left out so re-importing to refresh names or cohorts never wipes a group
 * an admin already picked in the whitelist panel.
 */
export function whitelistCsvUpsertFields(row: WhitelistCsvRow) {
	return {
		name: row.name,
		cohortId: row.cohortId ?? null,
		...(row.studyGroup ? { studyGroup: row.studyGroup } : {}),
	};
}

export const importWhitelistCsv = Effect.fn("importWhitelistCsv")((csvText: string) =>
	Effect.gen(function* () {
		const db = yield* Database;

		const parsed = Papa.parse<Record<string, unknown>>(csvText, whitelistCsvParseOptions);

		if (parsed.errors.length > 0) {
			return yield* new WhitelistImportFailedError({
				message: parsed.errors[0]?.message ?? "Failed to parse CSV",
			});
		}

		const rawRows = parsed.data ?? [];
		if (rawRows.length === 0) {
			return { importedCount: 0 } satisfies WhitelistImportResult;
		}

		const rows = rawRows.map((row, index) => {
			const studentId = normalizeStudentId(
				readRowValue(row, ["studentid", "student_id", "student", "id"]),
			);
			const name = readRowValue(row, ["name", "fullname", "full_name"]);
			const cohortId = readRowValue(row, ["cohortid", "cohort_id", "cohort"]) || null;
			const rawStudyGroup = readRowValue(row, [
				"studygroup",
				"study_group",
				"group",
			]).toLowerCase();
			const studyGroup =
				rawStudyGroup === "experiment" || rawStudyGroup === "control"
					? rawStudyGroup
					: null;

			if (!studentId) {
				throw new WhitelistImportFailedError({
					message: "Missing student id on row " + String(index + 1),
				});
			}
			if (!name) {
				throw new WhitelistImportFailedError({
					message: "Missing name on row " + String(index + 1),
				});
			}

			return Schema.decodeUnknownSync(WhitelistCsvRow)({
				studentId,
				name,
				cohortId,
				studyGroup,
			});
		});

		for (const row of rows) {
			yield* db
				.insert(whitelistEntries)
				.values({
					id: randomString(),
					studentId: row.studentId,
					name: row.name,
					cohortId: row.cohortId ?? null,
					studyGroup: row.studyGroup ?? null,
				})
				.onConflictDoUpdate({
					target: whitelistEntries.studentId,
					set: {
						...whitelistCsvUpsertFields(row),
						updatedAt: new Date(),
					},
				});
		}

		return { importedCount: rows.length } satisfies WhitelistImportResult;
	}),
);

export const updateWhitelistStudyGroup = Effect.fn("updateWhitelistStudyGroup")(function* (
	input: UpdateWhitelistStudyGroupInput,
) {
	const db = yield* Database;
	const updated = yield* db
		.update(whitelistEntries)
		.set({ studyGroup: input.studyGroup, updatedAt: new Date() })
		.where(and(eq(whitelistEntries.id, input.id), isNull(whitelistEntries.deletedAt)))
		.returning({ id: whitelistEntries.id });
	if (updated.length === 0) {
		return yield* new WhitelistEntryNotFoundError({ id: input.id });
	}
	return true;
});

export const deleteWhitelistEntry = Effect.fn("deleteWhitelistEntry")((entryId: string) =>
	Effect.gen(function* () {
		const db = yield* Database;
		yield* db
			.update(whitelistEntries)
			.set({ deletedAt: new Date() })
			.where(and(eq(whitelistEntries.id, entryId), isNull(whitelistEntries.deletedAt)));
		return true;
	}),
);

export const claimWhitelistEntry = Effect.fn("claimWhitelistEntry")(
	(studentId: string, userId: string) =>
		Effect.gen(function* () {
			const db = yield* Database;
			const normalizedStudentId = normalizeStudentId(studentId);

			const entry = yield* getWhitelistEntryByStudentId(normalizedStudentId);
			if (entry.claimedUserId) {
				return yield* new WhitelistAlreadyClaimedError({ studentId: normalizedStudentId });
			}

			yield* db
				.update(whitelistEntries)
				.set({
					claimedUserId: userId,
					claimedAt: new Date(),
					updatedAt: new Date(),
				})
				.where(eq(whitelistEntries.studentId, normalizedStudentId));

			return entry;
		}),
);

export const listUnregisteredWhitelist = listUnregisteredWhitelistEntries;
