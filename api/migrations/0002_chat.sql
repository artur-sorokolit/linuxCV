CREATE TABLE `chat_messages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`session_id` text NOT NULL,
	`seq` integer NOT NULL,
	`role` text NOT NULL,
	`content` text NOT NULL,
	`status` text,
	`model` text,
	`model_used` text,
	`error` text,
	`latency_ms` integer,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `chat_sessions`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "chk_chat_messages_outcome" CHECK(("chat_messages"."role" = 'user' AND "chat_messages"."status" IS NULL) OR ("chat_messages"."role" = 'assistant' AND "chat_messages"."status" IS NOT NULL AND "chat_messages"."status" IN ('ok', 'refused', 'error')))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_chat_messages_session_seq` ON `chat_messages` (`session_id`,`seq`);--> statement-breakpoint
CREATE INDEX `idx_chat_messages_created_at` ON `chat_messages` (`created_at`);--> statement-breakpoint
CREATE TABLE `chat_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`visitor_token` text NOT NULL,
	`title` text,
	`model` text,
	`ip_hash` text,
	`message_count` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`last_message_at` text,
	`reviewed_at` text,
	`owner_note` text,
	FOREIGN KEY (`visitor_token`) REFERENCES `visitors`(`token`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_chat_sessions_visitor` ON `chat_sessions` (`visitor_token`,`last_message_at`);--> statement-breakpoint
CREATE INDEX `idx_chat_sessions_last_message` ON `chat_sessions` (`last_message_at`);--> statement-breakpoint
CREATE TABLE `visitors` (
	`token` text PRIMARY KEY NOT NULL,
	`ip_hash` text,
	`ua_browser` text,
	`ua_os` text,
	`is_bot` integer DEFAULT false NOT NULL,
	`country` text,
	`note` text,
	`first_seen` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`last_seen` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_visitors_ip_hash` ON `visitors` (`ip_hash`);