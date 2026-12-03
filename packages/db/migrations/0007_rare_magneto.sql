CREATE TABLE `interest_embeddings` (
	`interest_key` text NOT NULL,
	`model` text NOT NULL,
	`input` text NOT NULL,
	`vector` text NOT NULL,
	PRIMARY KEY(`interest_key`, `model`),
	FOREIGN KEY (`interest_key`) REFERENCES `interests`(`key`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `paper_embeddings` (
	`paper_id` text PRIMARY KEY NOT NULL,
	`model` text NOT NULL,
	`input` text NOT NULL,
	`vector` text NOT NULL,
	`catalog_version` text NOT NULL,
	`classified_at` integer NOT NULL,
	FOREIGN KEY (`paper_id`) REFERENCES `papers`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `paper_interests` (
	`paper_id` text NOT NULL,
	`interest_key` text NOT NULL,
	`score` real NOT NULL,
	PRIMARY KEY(`paper_id`, `interest_key`),
	FOREIGN KEY (`paper_id`) REFERENCES `paper_embeddings`(`paper_id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`interest_key`) REFERENCES `interests`(`key`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `paper_interests_interest_idx` ON `paper_interests` (`interest_key`,`paper_id`);