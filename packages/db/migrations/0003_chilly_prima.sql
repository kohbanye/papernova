CREATE TABLE `recent_works_scan` (
	`source` text PRIMARY KEY NOT NULL,
	`day` text NOT NULL,
	`cursor` text
);
--> statement-breakpoint
CREATE INDEX `paper_openalex_work_idx` ON `paper_openalex` (`work_id`);