CREATE TABLE `study_participants` (
	`assignment_id` text NOT NULL,
	`user_id` text NOT NULL,
	`study_group` text NOT NULL,
	`segment_config_id` text NOT NULL,
	`segment_config_name` text NOT NULL,
	`started_at` integer NOT NULL,
	PRIMARY KEY(`assignment_id`, `user_id`),
	FOREIGN KEY (`assignment_id`) REFERENCES `assignments`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `form_responses` ADD `assignment_id` text REFERENCES assignments(id);
--> statement-breakpoint
-- Capture the treatment in the same statement as the pre-test. A missing
-- group or retired configuration must roll back the response too.
CREATE TRIGGER record_study_participant AFTER INSERT ON form_responses
WHEN EXISTS (SELECT 1 FROM assignments WHERE id = NEW.assignment_id
  AND group_config_ids IS NOT NULL AND pre_test_form_id = NEW.form_id)
BEGIN
  INSERT INTO study_participants (assignment_id, user_id, study_group, segment_config_id, segment_config_name, started_at)
  SELECT a.id, u.id, u.study_group, c.id, c.name, NEW.submitted_at
  FROM assignments a JOIN user u ON u.id = NEW.user_id
  LEFT JOIN segment_configs c ON c.goal_map_id = a.goal_map_id AND c.deleted_at IS NULL
    AND c.id = json_extract(a.group_config_ids, '$.' || u.study_group)
  WHERE a.id = NEW.assignment_id;
END;
--> statement-breakpoint
-- Serialize the first submission against concurrent edits from another tab.
CREATE TRIGGER lock_study_design BEFORE UPDATE OF group_config_ids, allowed_config_ids,
  config_policy, allow_full_map, pre_test_form_id, post_test_form_id, delayed_post_test_form_id,
  tam_form_id, questionnaire_form_id, delayed_post_test_delay_days, goal_map_id, kit_id,
  reading_material, time_limit_minutes, start_date, due_at ON assignments
WHEN EXISTS (SELECT 1 FROM study_participants WHERE assignment_id = OLD.id)
BEGIN
  SELECT RAISE(ABORT, 'Study already started');
END;
--> statement-breakpoint
-- Protect both designs, even when only one group has submitted a pre-test.
CREATE VIEW locked_study_configs AS
SELECT j.value AS config_id FROM assignments a, json_each(a.group_config_ids) j
WHERE EXISTS (SELECT 1 FROM study_participants WHERE assignment_id = a.id);
--> statement-breakpoint
CREATE TRIGGER lock_study_segment_insert BEFORE INSERT ON map_segments
WHEN NEW.config_id IN (SELECT config_id FROM locked_study_configs)
BEGIN
  SELECT RAISE(ABORT, 'Study segments are locked');
END;
--> statement-breakpoint
CREATE TRIGGER lock_study_segment_update BEFORE UPDATE ON map_segments
WHEN OLD.config_id IN (SELECT config_id FROM locked_study_configs)
  OR NEW.config_id IN (SELECT config_id FROM locked_study_configs)
BEGIN
  SELECT RAISE(ABORT, 'Study segments are locked');
END;
--> statement-breakpoint
CREATE TRIGGER lock_study_config BEFORE UPDATE OF name, deleted_at ON segment_configs
WHEN OLD.id IN (SELECT config_id FROM locked_study_configs)
BEGIN
  SELECT RAISE(ABORT, 'Study configuration is locked');
END;
