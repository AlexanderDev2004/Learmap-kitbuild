import * as SqliteDrizzle from "@effect/sql-drizzle/Sqlite";
import { LibsqlClient } from "@effect/sql-libsql";
import { createClient } from "@libsql/client";
import { Effect, Layer, Schema } from "effect";
import Papa from "papaparse";
import { expect, it } from "vite-plus/test";

import { exportAnalyticsData } from "./analytics-service.mutations";
import { getAnalyticsForAssignment } from "./analytics-service.queries";
import { AssignmentAnalyticsSchema } from "./analytics-service.shared";
import { buildSheetRows, sheetRowsToCsv } from "./sheet-analytics";

it("keeps historical participants and only scores responses attributable to this assignment", async () => {
	const db = createClient({ url: "file::memory:" });
	try {
		await db.executeMultiple(`
			CREATE TABLE assignments (id, title, goal_map_id, kit_id, created_by, created_at, due_at,
				pre_test_form_id, post_test_form_id, delayed_post_test_form_id, questionnaire_form_id,
				tam_form_id, group_config_ids, deleted_at);
			INSERT INTO assignments VALUES
				('a','Assignment','g','k','teacher',1,2,'pre','post','late',NULL,NULL,NULL,NULL),
				('archived','Other','g','k','teacher',1,2,'pre',NULL,NULL,NULL,NULL,NULL,3);
			CREATE TABLE goal_maps (id, title, nodes, edges, direction, deleted_at);
			INSERT INTO goal_maps VALUES ('g','Goal','[]','[]','bi',NULL);
			CREATE TABLE user (id, name, email, student_id, study_group, deleted_at);
			INSERT INTO user VALUES ('u','Removed','u@example.org',NULL,'experiment',NULL),
				('v','Target','v@example.org',NULL,'control',NULL),
				('w','Mapped','w@example.org',NULL,'experiment',NULL),
				('x','Snapshot only','x@example.org',NULL,'experiment',NULL);
			CREATE TABLE assignment_targets (assignment_id, user_id, cohort_id, deleted_at);
			INSERT INTO assignment_targets VALUES ('a','v',NULL,NULL);
			CREATE TABLE study_participants (assignment_id, user_id, study_group, segment_config_id, segment_config_name, started_at);
			INSERT INTO study_participants VALUES ('a','u','control','old','Original',1),
				('a','w','control','old','Original',1), ('a','x','control','old','Original',1);
			CREATE TABLE segment_configs (id, goal_map_id, name);
			INSERT INTO segment_configs VALUES ('old','g','Renamed');
			CREATE TABLE map_segments (id, config_id);
			CREATE TABLE segment_activity (assignment_id, user_id, segment_id, attempt, total_ms, deleted_at);
			CREATE TABLE learner_maps (id, assignment_id, user_id, status, attempt, submitted_at, first_interaction_at,
				segment_config_id, config_selection, config_chosen_at, updated_at, deleted_at);
			INSERT INTO learner_maps VALUES ('m','a','w','draft',1,NULL,NULL,'old','pinned',1,1,NULL);
			CREATE TABLE diagnoses (learner_map_id, score, per_link, created_at, deleted_at);
			INSERT INTO diagnoses VALUES ('m',0.9,NULL,1,NULL);
			CREATE TABLE forms (id, title, type, deleted_at);
			CREATE TABLE questions (id, form_id, type, options, order_index, deleted_at);
			INSERT INTO questions (id, form_id, type) VALUES ('q1','pre','mcq'),('q2','post','mcq'),('q3','late','mcq');
			UPDATE questions SET options = '{"type":"mcq","options":[],"correctOptionIds":["yes"],"shuffle":false}';
			CREATE TABLE form_responses (assignment_id, form_id, user_id, answers, time_spent_seconds, deleted_at);
			INSERT INTO form_responses VALUES ('a','pre','u','{"q1":"no"}',10,NULL),
				(NULL,'post','u','{"q2":"yes"}',20,NULL), ('a','late','u','{"q3":"yes"}',30,NULL),
				(NULL,'pre','v','{"q1":"yes"}',10,NULL), ('archived','post','v','{"q2":"yes"}',20,NULL);
		`);
		const layer = SqliteDrizzle.layer.pipe(
			Layer.provide(LibsqlClient.layer({ liveClient: db })),
		);
		const analytics = await Effect.runPromise(
			getAnalyticsForAssignment("teacher", { assignmentId: "a" }).pipe(Effect.provide(layer)),
		);
		const rows = buildSheetRows(Schema.decodeUnknownSync(AssignmentAnalyticsSchema)(analytics));
		expect(rows).toHaveLength(4);
		expect(rows.find((row) => row.studentName === "Removed")).toMatchObject({
			studyGroup: "control",
			condition: "concept_map",
			configuration: "Original",
			status: "no_map",
			preTest: "0/1",
			postTest: "1/1",
			delayedTest: "1/1",
			delayedTestDurationSeconds: 30,
			prePostDelta: 100,
			completeness: "missing_map; possible_dropout",
		});
		expect(rows.find((row) => row.studentName === "Target")).toMatchObject({
			condition: "summarizing",
			preTestScore: null,
			postTestScore: null,
			completeness: "not_started",
		});
		expect(rows.find((row) => row.studentName === "Mapped")).toMatchObject({
			studyGroup: "control",
			configuration: "Original",
			mapScore: null,
			status: "draft",
		});
		expect(analytics.summary.avgScore).toBeNull();
		expect(rows.find((row) => row.studentName === "Snapshot only")?.completeness).toContain(
			"missing_pre_test",
		);
		expect(sheetRowsToCsv(rows)).toContain("Participant Completeness");
		for (const format of ["csv", "prepost"] as const) {
			const csv = Effect.runSync(exportAnalyticsData({ analytics, format }));
			const parsed = Papa.parse<Record<string, string>>(csv.data, { header: true });
			expect(parsed.errors).toEqual([]);
			const removed = parsed.data.find((row) => row.UserID === "u");
			expect(removed).toMatchObject({
				StudyGroup: "control",
				SegmentConfigID: "old",
				PreTestScore: "0",
				PostTestScore: "100",
				DelayedPostTestScore: "100",
				ParticipantCompleteness: "missing_map; possible_dropout",
				...(format === "csv"
					? { SegmentConfigName: "Original", PreTestDurationSeconds: "10" }
					: {
							Segmentation: "Original",
							Gain: "100",
							DelayedGain: "100",
							Attempts: "0",
							FinalMapScore: "",
						}),
			});
		}
	} finally {
		db.close();
	}
});
