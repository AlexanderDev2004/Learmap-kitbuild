import * as SqliteDrizzle from "@effect/sql-drizzle/Sqlite";
import { LibsqlClient } from "@effect/sql-libsql";
import { createClient } from "@libsql/client";
import { Effect, Layer, Schema } from "effect";
import { ParseError } from "effect/ParseResult";
import Papa from "papaparse";
import { describe, expect, it } from "vite-plus/test";

import {
	updateWhitelistStudyGroup,
	whitelistCsvParseOptions,
	whitelistCsvUpsertFields,
} from "./whitelist-service.mutations";
import { WhitelistCsvRow, WhitelistImportFailedError } from "./whitelist-service.shared";

function assertParses(value: unknown) {
	return Schema.decodeUnknownSync(WhitelistCsvRow)(value);
}

function assertFails(value: unknown) {
	expect(() => Schema.decodeUnknownSync(WhitelistCsvRow)(value)).toThrow(ParseError);
}

describe("WhitelistCsvRow schema", () => {
	it("should validate a valid CSV row", () => {
		const row = assertParses({ studentId: "s12345", name: "Alice" });
		expect(row.studentId).toBe("s12345");
		expect(row.name).toBe("Alice");
		expect(row.cohortId).toBeUndefined();
	});

	it("should reject row with empty studentId", () => {
		assertFails({ studentId: "", name: "Alice" });
	});

	it("should reject row with empty name", () => {
		assertFails({ studentId: "s12345", name: "" });
	});

	it("should accept row with optional cohortId", () => {
		const row = assertParses({ studentId: "s12345", name: "Alice", cohortId: "c1" });
		expect(row.cohortId).toBe("c1");
	});

	it("should accept row with null cohortId", () => {
		const row = assertParses({ studentId: "s12345", name: "Alice", cohortId: null });
		// nullable with optionalWith converts null to undefined
		expect(row.cohortId).toBeUndefined();
	});

	it("should accept row with studyGroup experiment", () => {
		const row = assertParses({ studentId: "s12345", name: "Alice", studyGroup: "experiment" });
		expect(row.studyGroup).toBe("experiment");
	});

	it("should accept row with studyGroup control", () => {
		const row = assertParses({ studentId: "s12345", name: "Alice", studyGroup: "control" });
		expect(row.studyGroup).toBe("control");
	});

	it("should accept row without studyGroup", () => {
		const row = assertParses({ studentId: "s12345", name: "Alice" });
		expect(row.studyGroup).toBeUndefined();
	});

	it("should accept row with null studyGroup", () => {
		const row = assertParses({ studentId: "s12345", name: "Alice", studyGroup: null });
		expect(row.studyGroup).toBeUndefined();
	});

	it("should reject row with unknown studyGroup value", () => {
		assertFails({ studentId: "s12345", name: "Alice", studyGroup: "banana" });
	});
});

describe("whitelistCsvParseOptions", () => {
	it("should parse semicolon-separated CSV (Excel Indonesian locale)", () => {
		const csv = [
			"Student ID;Name;Cohort;Group",
			"2210001;Budi Santoso;;experiment",
			"2210002;Siti Aminah;;control",
			"2210003;Andi Wijaya;;",
		].join("\n");

		const parsed = Papa.parse<Record<string, unknown>>(csv, whitelistCsvParseOptions);
		expect(parsed.errors).toHaveLength(0);
		expect(parsed.data).toHaveLength(3);
		expect(parsed.data[0]?.["studentid"]).toBe("2210001");
		expect(parsed.data[0]?.["name"]).toBe("Budi Santoso");
		expect(parsed.data[0]?.["group"]).toBe("experiment");
		expect(parsed.data[2]?.["group"]).toBe("");
	});

	it("should parse comma-separated CSV (other locales)", () => {
		const csv = ["Student ID,Name,Cohort,Group", "2210001,Budi Santoso,,experiment"].join("\n");

		const parsed = Papa.parse<Record<string, unknown>>(csv, whitelistCsvParseOptions);
		expect(parsed.errors).toHaveLength(0);
		expect(parsed.data[0]?.["studentid"]).toBe("2210001");
		expect(parsed.data[0]?.["group"]).toBe("experiment");
	});
});

describe("WhitelistImportFailedError", () => {
	it("should create error with message", () => {
		const error = new WhitelistImportFailedError({ message: "Failed to parse CSV" });
		expect(error._tag).toBe("WhitelistImportFailedError");
		expect(error.message).toBe("Failed to parse CSV");
	});
});

describe("whitelistCsvUpsertFields", () => {
	it("omits studyGroup when the CSV Group cell is empty so a re-import keeps it", () => {
		const row = assertParses({ studentId: "s12345", name: "Alice" });
		const fields = whitelistCsvUpsertFields(row);
		expect(fields).toEqual({ name: "Alice", cohortId: null });
		expect("studyGroup" in fields).toBe(false);
	});

	it("includes studyGroup when the CSV provides one", () => {
		const row = assertParses({ studentId: "s12345", name: "Alice", studyGroup: "control" });
		expect(whitelistCsvUpsertFields(row)).toEqual({
			name: "Alice",
			cohortId: null,
			studyGroup: "control",
		});
	});
});

describe("updateWhitelistStudyGroup", () => {
	it("updates a live entry and reports missing or deleted entries", async () => {
		const url = "file::memory:?cache=shared";
		const raw = createClient({ url });
		await raw.execute("DROP TABLE IF EXISTS whitelist_entries");
		await raw.execute(`CREATE TABLE whitelist_entries (
			id text PRIMARY KEY NOT NULL,
			student_id text NOT NULL,
			name text NOT NULL,
			cohort_id text,
			study_group text,
			claimed_user_id text,
			claimed_at integer,
			created_at integer DEFAULT 0 NOT NULL,
			updated_at integer DEFAULT 0 NOT NULL,
			deleted_at integer
		)`);
		await raw.execute({
			sql: "INSERT INTO whitelist_entries (id, student_id, name, study_group) VALUES (?, ?, ?, ?)",
			args: ["w-active", "s1", "Alice", null],
		});
		await raw.execute({
			sql: "INSERT INTO whitelist_entries (id, student_id, name, study_group, deleted_at) VALUES (?, ?, ?, ?, ?)",
			args: ["w-deleted", "s2", "Bob", "control", 1],
		});

		const layer = SqliteDrizzle.layer.pipe(
			Layer.provide(LibsqlClient.layer({ liveClient: raw })),
		);
		const program = Effect.gen(function* () {
			const updated = yield* updateWhitelistStudyGroup({
				id: "w-active",
				studyGroup: "experiment",
			});
			const missing = yield* Effect.flip(
				updateWhitelistStudyGroup({ id: "w-missing", studyGroup: "control" }),
			);
			const deleted = yield* Effect.flip(
				updateWhitelistStudyGroup({ id: "w-deleted", studyGroup: "experiment" }),
			);
			return { updated, missing, deleted };
		});
		const result = await Effect.runPromise(program.pipe(Effect.provide(layer)));

		expect(result.updated).toBe(true);
		expect(result.missing).toMatchObject({
			_tag: "WhitelistEntryNotFoundError",
			id: "w-missing",
		});
		expect(result.deleted).toMatchObject({
			_tag: "WhitelistEntryNotFoundError",
			id: "w-deleted",
		});

		const activeRow = await raw.execute({
			sql: "SELECT study_group FROM whitelist_entries WHERE id = ?",
			args: ["w-active"],
		});
		expect(activeRow.rows[0]?.study_group).toBe("experiment");

		const deletedRow = await raw.execute({
			sql: "SELECT study_group FROM whitelist_entries WHERE id = ?",
			args: ["w-deleted"],
		});
		expect(deletedRow.rows[0]?.study_group).toBe("control");

		raw.close();
	});
});
