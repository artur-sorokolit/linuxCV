CREATE TABLE `web_vitals` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`metric_id` text NOT NULL,
	`path` text NOT NULL,
	`device` text NOT NULL,
	`metric` text NOT NULL,
	`value` real NOT NULL,
	`rating` text NOT NULL,
	`navigation_type` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `web_vitals_metric_id_unique` ON `web_vitals` (`metric_id`);--> statement-breakpoint
CREATE INDEX `idx_web_vitals_created_at` ON `web_vitals` (`created_at`);