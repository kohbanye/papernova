CREATE TABLE `__new_interests` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `key` text NOT NULL,
  `label` text NOT NULL,
  `description` text NOT NULL,
  `parent_id` integer REFERENCES `__new_interests`(`id`),
  `sort_order` integer DEFAULT 0 NOT NULL,
  `active` integer DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `interests_key_unique` ON `__new_interests` (`key`);
--> statement-breakpoint
WITH ids AS (
  SELECT `key`, row_number() OVER (ORDER BY `key`) AS id FROM interests
)
INSERT INTO `__new_interests` (`id`, `key`, `label`, `description`, `parent_id`, `sort_order`, `active`)
SELECT child.id, i.key, i.label, i.description, parent.id, i.sort_order, i.active
FROM interests i
JOIN ids child ON child.key = i.key
LEFT JOIN ids parent ON parent.key = i.parent_key;
--> statement-breakpoint
CREATE TABLE `__new_user_interests` (
  `user_id` text NOT NULL REFERENCES `users`(`id`) ON DELETE CASCADE,
  `interest_id` integer NOT NULL REFERENCES `__new_interests`(`id`),
  PRIMARY KEY (`user_id`, `interest_id`)
);
--> statement-breakpoint
INSERT INTO `__new_user_interests` (`user_id`, `interest_id`)
SELECT u.user_id, i.id FROM user_interests u
LEFT JOIN `__new_interests` i ON i.key = u.interest_key;
--> statement-breakpoint
CREATE TABLE `__new_interest_embeddings` (
  `interest_id` integer NOT NULL REFERENCES `__new_interests`(`id`) ON DELETE CASCADE,
  `model` text NOT NULL,
  `input` text NOT NULL,
  `vector` text NOT NULL,
  PRIMARY KEY (`interest_id`, `model`)
);
--> statement-breakpoint
INSERT INTO `__new_interest_embeddings` (`interest_id`, `model`, `input`, `vector`)
SELECT i.id, e.model, e.input, e.vector FROM interest_embeddings e
LEFT JOIN `__new_interests` i ON i.key = e.interest_key;
--> statement-breakpoint
CREATE TABLE `__new_paper_interests` (
  `paper_id` text NOT NULL REFERENCES `paper_embeddings`(`paper_id`) ON DELETE CASCADE,
  `interest_id` integer NOT NULL REFERENCES `__new_interests`(`id`),
  `score` real NOT NULL,
  PRIMARY KEY (`paper_id`, `interest_id`)
);
--> statement-breakpoint
INSERT INTO `__new_paper_interests` (`paper_id`, `interest_id`, `score`)
SELECT p.paper_id, i.id, p.score FROM paper_interests p
LEFT JOIN `__new_interests` i ON i.key = p.interest_key;
--> statement-breakpoint
DROP TABLE `user_interests`;
--> statement-breakpoint
DROP TABLE `interest_embeddings`;
--> statement-breakpoint
DROP TABLE `paper_interests`;
--> statement-breakpoint
DROP TABLE `interests`;
--> statement-breakpoint
ALTER TABLE `__new_interests` RENAME TO `interests`;
--> statement-breakpoint
ALTER TABLE `__new_user_interests` RENAME TO `user_interests`;
--> statement-breakpoint
ALTER TABLE `__new_interest_embeddings` RENAME TO `interest_embeddings`;
--> statement-breakpoint
ALTER TABLE `__new_paper_interests` RENAME TO `paper_interests`;
--> statement-breakpoint
CREATE INDEX `paper_interests_interest_idx` ON `paper_interests` (`interest_id`, `paper_id`);
