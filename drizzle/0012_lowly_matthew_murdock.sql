ALTER TABLE `learner_maps` ADD `segment_config_id` text REFERENCES segment_configs(id);--> statement-breakpoint
ALTER TABLE `learner_maps` ADD `config_selection` text;--> statement-breakpoint
ALTER TABLE `learner_maps` ADD `config_chosen_at` integer;--> statement-breakpoint
-- Backfill: record the treatment an in-flight attempt already works through.
-- A pinned assignment with one configuration becomes pinned, a pinned Full-only
-- assignment becomes full, and a student-choice assignment with a single option
-- becomes chosen. A real choice stays unset so the chooser asks once.
UPDATE `learner_maps`
SET `segment_config_id` = (
		SELECT json_extract(a.`allowed_config_ids`, '$[0]')
		FROM `assignments` a
		WHERE a.`id` = `learner_maps`.`assignment_id`
			AND a.`deleted_at` IS NULL
			AND a.`config_policy` = 'pinned'
			AND json_array_length(a.`allowed_config_ids`) = 1
	),
	`config_selection` = 'pinned',
	`config_chosen_at` = `learner_maps`.`created_at`
WHERE `learner_maps`.`config_selection` IS NULL
	AND EXISTS (
		SELECT 1 FROM `assignments` a
		WHERE a.`id` = `learner_maps`.`assignment_id`
			AND a.`deleted_at` IS NULL
			AND a.`config_policy` = 'pinned'
			AND json_array_length(a.`allowed_config_ids`) = 1
	);--> statement-breakpoint
UPDATE `learner_maps`
SET `segment_config_id` = NULL,
	`config_selection` = 'full',
	`config_chosen_at` = `learner_maps`.`created_at`
WHERE `learner_maps`.`config_selection` IS NULL
	AND EXISTS (
		SELECT 1 FROM `assignments` a
		WHERE a.`id` = `learner_maps`.`assignment_id`
			AND a.`deleted_at` IS NULL
			AND a.`config_policy` = 'pinned'
			AND a.`allow_full_map` = 1
			AND json_array_length(a.`allowed_config_ids`) = 0
	);--> statement-breakpoint
UPDATE `learner_maps`
SET `segment_config_id` = (
		SELECT json_extract(a.`allowed_config_ids`, '$[0]')
		FROM `assignments` a
		WHERE a.`id` = `learner_maps`.`assignment_id`
			AND a.`deleted_at` IS NULL
			AND a.`config_policy` = 'student-choice'
			AND a.`allow_full_map` = 0
			AND json_array_length(a.`allowed_config_ids`) = 1
	),
	`config_selection` = 'chosen',
	`config_chosen_at` = `learner_maps`.`created_at`
WHERE `learner_maps`.`config_selection` IS NULL
	AND EXISTS (
		SELECT 1 FROM `assignments` a
		WHERE a.`id` = `learner_maps`.`assignment_id`
			AND a.`deleted_at` IS NULL
			AND a.`config_policy` = 'student-choice'
			AND a.`allow_full_map` = 0
			AND json_array_length(a.`allowed_config_ids`) = 1
	);