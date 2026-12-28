import * as SqliteDrizzle from "@effect/sql-drizzle/Sqlite";
import { LibsqlClient } from "@effect/sql-libsql";
import { createClient } from "@libsql/client";
import { Effect, Layer } from "effect";
import { expect, it } from "vite-plus/test";

import { getFormResponses } from "./form-service.queries";

it("uses the assignment group mapping for response condition labels", async () => {
	const db = createClient({ url: "file::memory:" });
	try {
		await db.executeMultiple(`
			CREATE TABLE assignments (
				id text PRIMARY KEY,
				pre_test_form_id text,
				post_test_form_id text,
				delayed_post_test_form_id text,
				questionnaire_form_id text,
				tam_form_id text,
				group_config_ids text
			);
			INSERT INTO assignments (id, pre_test_form_id, group_config_ids) VALUES
				('mapped', 'form-mapped', '{"experiment":"cfg-depth","control":"cfg-paragraph"}'),
				('legacy', 'form-legacy', NULL);
			CREATE TABLE forms (
				id text PRIMARY KEY,
				title text NOT NULL,
				description text,
				type text NOT NULL,
				audience text NOT NULL,
				status text NOT NULL,
				show_answers integer NOT NULL,
				reading_material_sections text,
				unlock_conditions text,
				created_by text NOT NULL,
				created_at integer NOT NULL,
				updated_at integer NOT NULL,
				deleted_at integer
			);
			INSERT INTO forms VALUES
				('form-mapped', 'Mapped', NULL, 'pre_test', 'all', 'published', 0, NULL, NULL, 'teacher', 1, 1, NULL),
				('form-legacy', 'Legacy', NULL, 'pre_test', 'all', 'published', 0, NULL, NULL, 'teacher', 1, 1, NULL);
			CREATE TABLE questions (
				id text PRIMARY KEY,
				form_id text NOT NULL,
				type text NOT NULL,
				question_text text NOT NULL,
				options text,
				order_index integer NOT NULL,
				required integer NOT NULL,
				created_at integer NOT NULL,
				updated_at integer NOT NULL,
				deleted_at integer
			);
			INSERT INTO questions VALUES
				('q1', 'form-mapped', 'mcq', 'Q1', '{"type":"mcq","options":[{"id":"a","text":"A"},{"id":"b","text":"B"}],"correctOptionIds":["a"],"shuffle":false}', 0, 1, 1, 1, NULL),
				('q2', 'form-legacy', 'mcq', 'Q2', '{"type":"mcq","options":[{"id":"a","text":"A"},{"id":"b","text":"B"}],"correctOptionIds":["a"],"shuffle":false}', 0, 1, 1, 1, NULL);
			CREATE TABLE user (
				id text PRIMARY KEY,
				name text,
				email text NOT NULL,
				student_id text,
				study_group text,
				deleted_at integer
			);
			INSERT INTO user VALUES
				('u-mapped-control', 'Mapped Control', 'mc@example.org', NULL, 'control', NULL),
				('u-legacy-control', 'Legacy Control', 'lc@example.org', NULL, 'control', NULL),
				('u-participant', 'Participant', 'p@example.org', NULL, 'control', NULL);
			CREATE TABLE study_participants (
				assignment_id text NOT NULL,
				user_id text NOT NULL,
				study_group text NOT NULL,
				segment_config_id text NOT NULL,
				segment_config_name text NOT NULL,
				started_at integer NOT NULL,
				PRIMARY KEY (assignment_id, user_id)
			);
			INSERT INTO study_participants VALUES
				('mapped', 'u-participant', 'control', 'cfg-paragraph', 'Segmentasi Paragraf', 2);
			CREATE TABLE form_responses (
				id text PRIMARY KEY,
				assignment_id text,
				form_id text NOT NULL,
				user_id text NOT NULL,
				answers text NOT NULL,
				submitted_at integer,
				time_spent_seconds integer,
				created_at integer NOT NULL,
				updated_at integer NOT NULL,
				deleted_at integer
			);
			INSERT INTO form_responses VALUES
				('r-mapped', 'mapped', 'form-mapped', 'u-mapped-control', '{"q1":"a"}', 10, 5, 1, 1, NULL),
				('r-legacy-id', NULL, 'form-mapped', 'u-participant', '{"q1":"b"}', 20, 5, 1, 1, NULL),
				('r-legacy', 'legacy', 'form-legacy', 'u-legacy-control', '{"q2":"a"}', 30, 5, 1, 1, NULL);
		`);
		const layer = SqliteDrizzle.layer.pipe(
			Layer.provide(LibsqlClient.layer({ liveClient: db })),
		);
		const mapped = await Effect.runPromise(
			getFormResponses({ formId: "form-mapped", limit: 10 }).pipe(Effect.provide(layer)),
		);
		expect(mapped.responses.find((response) => response.id === "r-mapped")?.user).toMatchObject(
			{
				studyGroup: "control",
				condition: "concept_map",
				segmentation: null,
			},
		);
		expect(
			mapped.responses.find((response) => response.id === "r-legacy-id")?.user,
		).toMatchObject({
			studyGroup: "control",
			condition: "concept_map",
			segmentation: null,
		});
		const legacy = await Effect.runPromise(
			getFormResponses({ formId: "form-legacy", limit: 10 }).pipe(Effect.provide(layer)),
		);
		expect(legacy.responses.find((response) => response.id === "r-legacy")?.user).toMatchObject(
			{
				studyGroup: "control",
				condition: "summarizing",
			},
		);
	} finally {
		db.close();
	}
});
