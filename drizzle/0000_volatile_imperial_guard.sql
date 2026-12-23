CREATE TABLE `orders` (
	`reference` text PRIMARY KEY NOT NULL,
	`request_key` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`customer_name` text NOT NULL,
	`phone` text NOT NULL,
	`area` text NOT NULL,
	`notes` text NOT NULL,
	`payment_method` text NOT NULL,
	`payment_status` text DEFAULT 'Pending' NOT NULL,
	`status` text DEFAULT 'Requested' NOT NULL,
	`items_json` text NOT NULL,
	`subtotal` integer NOT NULL,
	`quantity` integer NOT NULL,
	`payload_hash` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `orders_request_key_unique` ON `orders` (`request_key`);--> statement-breakpoint
CREATE INDEX `orders_created_at_idx` ON `orders` (`created_at`);