CREATE TABLE `__new_ingestion_state` (
	`source` text PRIMARY KEY NOT NULL,
	`last_success_at` integer,
	`window_start` integer,
	`window_end` integer,
	`next_offset` integer DEFAULT 0 NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_ingestion_state`("source", "last_success_at") SELECT "source", "last_success_at" FROM `ingestion_state`;--> statement-breakpoint
DROP TABLE `ingestion_state`;--> statement-breakpoint
ALTER TABLE `__new_ingestion_state` RENAME TO `ingestion_state`;
