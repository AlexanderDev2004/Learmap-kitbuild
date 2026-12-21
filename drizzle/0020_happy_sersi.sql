DROP INDEX `segment_activity_assignment_user_segment_unique`;--> statement-breakpoint
ALTER TABLE `segment_activity` ADD `attempt` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `segment_activity_assignment_user_segment_attempt_unique` ON `segment_activity` (`assignment_id`,`user_id`,`segment_id`,`attempt`);