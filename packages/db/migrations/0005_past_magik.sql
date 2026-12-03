CREATE TABLE `user_preferences` (
	`user_id` text PRIMARY KEY NOT NULL,
	`interest_keys` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
