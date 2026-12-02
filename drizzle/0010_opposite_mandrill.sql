CREATE TABLE `segment_configs` (
	`id` text PRIMARY KEY NOT NULL,
	`goal_map_id` text NOT NULL,
	`name` text NOT NULL,
	`order_index` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`deleted_at` integer,
	FOREIGN KEY (`goal_map_id`) REFERENCES `goal_maps`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `segment_configs_goalMapId_idx` ON `segment_configs` (`goal_map_id`);--> statement-breakpoint
ALTER TABLE `map_segments` ADD `config_id` text REFERENCES segment_configs(id);--> statement-breakpoint
-- Backfill: one configuration per (Goal Map, legacy segment type). The id is
-- derived from both, so re-running the backfill can never duplicate a config.
INSERT OR IGNORE INTO `segment_configs` (`id`, `goal_map_id`, `name`, `order_index`, `created_at`, `updated_at`)
SELECT
	'segcfg_' || s.`goal_map_id` || '_' || s.`type`,
	s.`goal_map_id`,
	CASE s.`type` WHEN 'depth-topic' THEN 'Segmentasi Kedalaman' ELSE 'Segmentasi Paragraf' END,
	CASE s.`type` WHEN 'depth-topic' THEN 1 ELSE 0 END,
	cast(unixepoch('subsecond') * 1000 as integer),
	cast(unixepoch('subsecond') * 1000 as integer)
FROM `map_segments` s
WHERE s.`deleted_at` IS NULL
GROUP BY s.`goal_map_id`, s.`type`;
--> statement-breakpoint
UPDATE `map_segments`
SET `config_id` = 'segcfg_' || `goal_map_id` || '_' || `type`
WHERE `config_id` IS NULL
	AND EXISTS (
		SELECT 1 FROM `segment_configs` c
		WHERE c.`id` = 'segcfg_' || `map_segments`.`goal_map_id` || '_' || `map_segments`.`type`
	);
