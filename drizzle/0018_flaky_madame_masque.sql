ALTER TABLE `learner_maps` ADD `completed_treatment_counts` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
-- Backfill: count the treatment of an already submitted attempt so the chooser marks it done with its attempt count.
UPDATE `learner_maps`
SET `completed_treatment_counts` = json_object(`segment_config_id`, 1)
WHERE `status` = 'submitted'
	AND `segment_config_id` IS NOT NULL
	AND `config_selection` IN ('chosen', 'pinned')
	AND `completed_treatment_counts` = '{}';--> statement-breakpoint
UPDATE `learner_maps`
SET `completed_treatment_counts` = json_object('full', 1)
WHERE `status` = 'submitted'
	AND `config_selection` = 'full'
	AND `completed_treatment_counts` = '{}';