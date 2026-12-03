CREATE TABLE `interests` (
	`key` text PRIMARY KEY NOT NULL,
	`label` text NOT NULL,
	`description` text NOT NULL,
	`parent_key` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	FOREIGN KEY (`parent_key`) REFERENCES `interests`(`key`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `user_interests` (
	`user_id` text NOT NULL,
	`interest_key` text NOT NULL,
	PRIMARY KEY(`user_id`, `interest_key`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`interest_key`) REFERENCES `interests`(`key`) ON UPDATE no action ON DELETE no action
);
