CREATE TABLE `rate_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`bucket` text NOT NULL,
	`key` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_rate_events_bucket_key_created_at` ON `rate_events` (`bucket`,`key`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_rate_events_created_at` ON `rate_events` (`created_at`);