CREATE TABLE `ingestion_state` (
	`source` text PRIMARY KEY NOT NULL,
	`last_success_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `paper_identifiers` (
	`scheme` text NOT NULL,
	`value` text NOT NULL,
	`paper_id` text NOT NULL,
	PRIMARY KEY(`scheme`, `value`),
	FOREIGN KEY (`paper_id`) REFERENCES `papers`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `paper_identifiers_paper_idx` ON `paper_identifiers` (`paper_id`);--> statement-breakpoint
CREATE TABLE `paper_versions` (
	`paper_id` text NOT NULL,
	`source` text NOT NULL,
	`version` integer NOT NULL,
	`url` text NOT NULL,
	`updated_at` integer NOT NULL,
	PRIMARY KEY(`paper_id`, `source`, `version`),
	FOREIGN KEY (`paper_id`) REFERENCES `papers`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `papers` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`authors` text NOT NULL,
	`published_at` integer NOT NULL,
	`publication_type` text NOT NULL,
	`source_url` text NOT NULL,
	`source_updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `papers_latest_idx` ON `papers` (`published_at`,`id`);