-- Backfill any segment created by the old writer after 0010, so dropping the
-- legacy type cannot orphan it. Existing configurations are reused by id.
INSERT OR IGNORE INTO `segment_configs` (`id`, `goal_map_id`, `name`, `order_index`, `created_at`, `updated_at`)
SELECT
	'segcfg_' || s.`goal_map_id` || '_' || s.`type`,
	s.`goal_map_id`,
	CASE s.`type` WHEN 'depth-topic' THEN 'Segmentasi Kedalaman' ELSE 'Segmentasi Paragraf' END,
	CASE s.`type` WHEN 'depth-topic' THEN 1 ELSE 0 END,
	cast(unixepoch('subsecond') * 1000 as integer),
	cast(unixepoch('subsecond') * 1000 as integer)
FROM `map_segments` s
WHERE s.`config_id` IS NULL
	AND s.`deleted_at` IS NULL
GROUP BY s.`goal_map_id`, s.`type`;--> statement-breakpoint
UPDATE `map_segments`
SET `config_id` = 'segcfg_' || `goal_map_id` || '_' || `type`
WHERE `config_id` IS NULL
	AND `deleted_at` IS NULL
	AND EXISTS (
		SELECT 1 FROM `segment_configs` c
		WHERE c.`id` = 'segcfg_' || `map_segments`.`goal_map_id` || '_' || `map_segments`.`type`
	);--> statement-breakpoint
-- Configurations are now the only segmentation source of truth. Assignment
-- offers and learner treatment were backfilled by 0011/0012.
ALTER TABLE `assignments` DROP COLUMN `segment_model`;--> statement-breakpoint
ALTER TABLE `map_segments` DROP COLUMN `type`;
