CREATE TABLE `admin_form_tokens` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`purpose` text NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `admin_form_tokens_expires_idx` ON `admin_form_tokens` (`expires_at`);