import { readFileSync } from "node:fs";
import path from "node:path";

import { createClient } from "@libsql/client";
import { expect, it } from "vite-plus/test";

it("freezes the first pre-test treatment and locks both designs", async () => {
	const db = createClient({ url: "file::memory:" });
	try {
		await db.executeMultiple(`
			CREATE TABLE user (id text PRIMARY KEY, study_group text);
			CREATE TABLE assignments (id text PRIMARY KEY, goal_map_id text, kit_id text,
				group_config_ids text, allowed_config_ids text, config_policy text,
				allow_full_map integer, pre_test_form_id text, post_test_form_id text,
				delayed_post_test_form_id text, tam_form_id text, questionnaire_form_id text,
				delayed_post_test_delay_days integer, reading_material text, time_limit_minutes integer,
				start_date integer, due_at integer, deleted_at integer);
			CREATE TABLE segment_configs (id text PRIMARY KEY, goal_map_id text, name text, deleted_at integer);
			CREATE TABLE map_segments (id text PRIMARY KEY, goal_map_id text, config_id text,
				node_ids text, deleted_at integer);
			CREATE TABLE form_responses (id text PRIMARY KEY, form_id text, user_id text,
				answers text, submitted_at integer, deleted_at integer);
			INSERT INTO user VALUES ('u', 'control'), ('v', 'experiment');
			INSERT INTO assignments (id, goal_map_id, kit_id, group_config_ids, allowed_config_ids,
				config_policy, allow_full_map, pre_test_form_id, post_test_form_id)
				VALUES ('a', 'g', 'k', '{"experiment":"e","control":"c"}', '[]', 'pinned', 0, 'pre', 'post');
			INSERT INTO segment_configs VALUES ('c', 'g', 'Segmentasi Topik', NULL),
				('e', 'g', 'Segmentasi Kedalaman', NULL);
			INSERT INTO map_segments VALUES ('sc', 'g', 'c', '[]', NULL), ('se', 'g', 'e', '[]', NULL);
		`);
		const sql = readFileSync(
			path.join(process.cwd(), "drizzle/0022_study_participants.sql"),
			"utf8",
		);
		for (const statement of sql.split("--> statement-breakpoint")) {
			if (statement.trim()) await db.execute(statement.trim());
		}
		await db.execute({
			sql: "INSERT INTO form_responses (id, form_id, user_id, answers, submitted_at, assignment_id) VALUES ('r', 'pre', 'u', '{}', 123, 'a')",
		});
		const participant = await db.execute("SELECT * FROM study_participants");
		expect(participant.rows).toEqual([
			{
				assignment_id: "a",
				user_id: "u",
				study_group: "control",
				segment_config_id: "c",
				segment_config_name: "Segmentasi Topik",
				started_at: 123,
			},
		]);
		await expect(
			db.execute("UPDATE user SET study_group = 'experiment' WHERE id = 'u'"),
		).resolves.toBeDefined();
		await expect(
			db.execute(
				'UPDATE assignments SET group_config_ids = \'{"experiment":"c","control":"e"}\' WHERE id = \'a\'',
			),
		).rejects.toThrow(/Study already started/);
		await expect(
			db.execute("UPDATE map_segments SET node_ids = '[]' WHERE id = 'se'"),
		).rejects.toThrow(/Study segments are locked/);
		await expect(
			db.execute("UPDATE segment_configs SET name = 'Changed' WHERE id = 'c'"),
		).rejects.toThrow(/Study configuration is locked/);
		// The second group's pre-test is still attributed to its own frozen design.
		await db.execute({
			sql: "INSERT INTO form_responses (id, form_id, user_id, answers, submitted_at, assignment_id) VALUES ('r2', 'pre', 'v', '{}', 456, 'a')",
		});
		const both = await db.execute(
			"SELECT study_group, segment_config_id FROM study_participants ORDER BY user_id",
		);
		expect(both.rows).toEqual([
			{ study_group: "control", segment_config_id: "c" },
			{ study_group: "experiment", segment_config_id: "e" },
		]);
	} finally {
		db.close();
	}
});

it("rejects a mapped pre-test when the group or configuration is missing", async () => {
	const db = createClient({ url: "file::memory:" });
	try {
		await db.executeMultiple(`
			CREATE TABLE user (id text PRIMARY KEY, study_group text);
			CREATE TABLE assignments (id text PRIMARY KEY, goal_map_id text, kit_id text,
				group_config_ids text, allowed_config_ids text, config_policy text,
				allow_full_map integer, pre_test_form_id text, post_test_form_id text,
				delayed_post_test_form_id text, tam_form_id text, questionnaire_form_id text,
				delayed_post_test_delay_days integer, reading_material text, time_limit_minutes integer,
				start_date integer, due_at integer, deleted_at integer);
			CREATE TABLE segment_configs (id text PRIMARY KEY, goal_map_id text, name text, deleted_at integer);
			CREATE TABLE map_segments (id text PRIMARY KEY, goal_map_id text, config_id text,
				node_ids text, deleted_at integer);
			CREATE TABLE form_responses (id text PRIMARY KEY, form_id text, user_id text,
				answers text, submitted_at integer, deleted_at integer);
			INSERT INTO user VALUES ('u', 'control'), ('v', NULL);
			INSERT INTO assignments (id, goal_map_id, kit_id, group_config_ids, allowed_config_ids,
				config_policy, allow_full_map, pre_test_form_id, post_test_form_id)
				VALUES ('a', 'g', 'k', '{"experiment":"e","control":"c"}', '[]', 'pinned', 0, 'pre', 'post');
			INSERT INTO segment_configs VALUES ('c', 'g', 'Topik', NULL), ('e', 'g', 'Kedalaman', NULL);
			INSERT INTO map_segments VALUES ('sc', 'g', 'c', '[]', NULL), ('se', 'g', 'e', '[]', NULL);
		`);
		const sql = readFileSync(
			path.join(process.cwd(), "drizzle/0022_study_participants.sql"),
			"utf8",
		);
		for (const statement of sql.split("--> statement-breakpoint")) {
			if (statement.trim()) await db.execute(statement.trim());
		}
		await expect(
			db.execute({
				sql: "INSERT INTO form_responses (id, form_id, user_id, answers, submitted_at, assignment_id) VALUES ('r', 'pre', 'v', '{}', 1, 'a')",
			}),
		).rejects.toThrow();
		expect((await db.execute("SELECT * FROM study_participants")).rows).toEqual([]);
	} finally {
		db.close();
	}
});
