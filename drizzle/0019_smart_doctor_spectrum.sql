ALTER TABLE `learner_maps` ADD `completed_treatment_scores` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
-- Backfill: record the latest diagnosis score of an already submitted attempt.
UPDATE `learner_maps`
SET `completed_treatment_scores` = json_object(
	`segment_config_id`,
	(
		SELECT d.`score` FROM `diagnoses` d
		WHERE d.`learner_map_id` = `learner_maps`.`id`
			AND d.`deleted_at` IS NULL
			AND d.`score` IS NOT NULL
		ORDER BY d.`created_at` DESC
		LIMIT 1
	)
)
WHERE `status` = 'submitted'
	AND `segment_config_id` IS NOT NULL
	AND `config_selection` IN ('chosen', 'pinned')
	AND `completed_treatment_scores` = '{}'
	AND EXISTS (
		SELECT 1 FROM `diagnoses` d
		WHERE d.`learner_map_id` = `learner_maps`.`id`
			AND d.`deleted_at` IS NULL
			AND d.`score` IS NOT NULL
	);--> statement-breakpoint
UPDATE `learner_maps`
SET `completed_treatment_scores` = json_object(
	'full',
	(
		SELECT d.`score` FROM `diagnoses` d
		WHERE d.`learner_map_id` = `learner_maps`.`id`
			AND d.`deleted_at` IS NULL
			AND d.`score` IS NOT NULL
		ORDER BY d.`created_at` DESC
		LIMIT 1
	)
)
WHERE `status` = 'submitted'
	AND `config_selection` = 'full'
	AND `completed_treatment_scores` = '{}'
	AND EXISTS (
		SELECT 1 FROM `diagnoses` d
		WHERE d.`learner_map_id` = `learner_maps`.`id`
			AND d.`deleted_at` IS NULL
			AND d.`score` IS NOT NULL
	);