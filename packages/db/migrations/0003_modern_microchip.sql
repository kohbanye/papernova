ALTER TABLE `ingestion_state` ADD `scan_day` text;--> statement-breakpoint
ALTER TABLE `ingestion_state` ADD `next_cursor` text;--> statement-breakpoint
CREATE INDEX `paper_openalex_work_idx` ON `paper_openalex` (`work_id`);