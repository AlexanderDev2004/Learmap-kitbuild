ALTER TABLE `assignments` ADD `allowed_config_ids` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `assignments` ADD `config_policy` text DEFAULT 'pinned' NOT NULL;--> statement-breakpoint
ALTER TABLE `assignments` ADD `allow_full_map` integer DEFAULT true NOT NULL;--> statement-breakpoint
-- Backfill: translate the legacy segmentation model into an offer. Runs after
-- 0010, so each map's per-model configuration ids exist. A paragraph or
-- depth-topic assignment becomes that configuration, pinned; `both` becomes
-- every configuration of the map, chosen by the student; `none` stays Full only.
UPDATE `assignments`
SET `allowed_config_ids` = COALESCE((
	SELECT json_group_array(ordered.`id`)
	FROM (
		SELECT c.`id`
		FROM `segment_configs` c
		WHERE c.`deleted_at` IS NULL
			AND c.`goal_map_id` = `assignments`.`goal_map_id`
			AND (
				c.`id` = 'segcfg_' || `assignments`.`goal_map_id` || '_' || `assignments`.`segment_model`
				OR (
					NOT EXISTS (
						SELECT 1 FROM `segment_configs` d
						WHERE d.`id` = 'segcfg_' || `assignments`.`goal_map_id` || '_' || `assignments`.`segment_model`
							AND d.`deleted_at` IS NULL
					)
					AND EXISTS (
						SELECT 1 FROM `map_segments` s
						WHERE s.`config_id` = c.`id` AND s.`deleted_at` IS NULL
							AND s.`type` = `assignments`.`segment_model`
					)
				)
			)
		ORDER BY c.`order_index`, c.`created_at`
	) ordered
), '[]'),
`config_policy` = 'pinned',
`allow_full_map` = 1
WHERE `assignments`.`segment_model` IN ('paragraph', 'depth-topic');--> statement-breakpoint
UPDATE `assignments`
SET `allow_full_map` = CASE WHEN json_array_length(`allowed_config_ids`) > 0 THEN 0 ELSE 1 END
WHERE `assignments`.`segment_model` IN ('paragraph', 'depth-topic');--> statement-breakpoint
UPDATE `assignments`
SET `allowed_config_ids` = COALESCE((
	SELECT json_group_array(ordered.`id`)
	FROM (
		SELECT c.`id`
		FROM `segment_configs` c
		WHERE c.`deleted_at` IS NULL AND c.`goal_map_id` = `assignments`.`goal_map_id`
		ORDER BY c.`order_index`, c.`created_at`
	) ordered
), '[]'),
`config_policy` = 'student-choice',
`allow_full_map` = 1
WHERE `assignments`.`segment_model` = 'both';--> statement-breakpoint
UPDATE `assignments`
SET `allow_full_map` = CASE WHEN json_array_length(`allowed_config_ids`) > 0 THEN 0 ELSE 1 END
WHERE `assignments`.`segment_model` = 'both';--> statement-breakpoint
UPDATE `assignments`
SET `allowed_config_ids` = '[]', `config_policy` = 'pinned', `allow_full_map` = 1
WHERE `assignments`.`segment_model` = 'none';