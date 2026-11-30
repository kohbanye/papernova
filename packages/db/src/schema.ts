import { index, integer, primaryKey, real, sqliteTable, text } from "drizzle-orm/sqlite-core"

export const papers = sqliteTable(
  "papers",
  {
    id: text().primaryKey(),
    title: text().notNull(),
    authors: text({ mode: "json" }).$type<string[]>().notNull(),
    publishedAt: integer("published_at").notNull(),
    publicationType: text("publication_type", {
      enum: ["preprint", "journal", "conference"],
    }).notNull(),
    sourceUrl: text("source_url").notNull(),
    sourceUpdatedAt: integer("source_updated_at").notNull(),
  },
  (table) => [index("papers_latest_idx").on(table.publishedAt, table.id)],
)

export const paperIdentifiers = sqliteTable(
  "paper_identifiers",
  {
    scheme: text().notNull(),
    value: text().notNull(),
    paperId: text("paper_id")
      .notNull()
      .references(() => papers.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.scheme, table.value] }),
    index("paper_identifiers_paper_idx").on(table.paperId),
  ],
)

export const paperVersions = sqliteTable(
  "paper_versions",
  {
    paperId: text("paper_id")
      .notNull()
      .references(() => papers.id, { onDelete: "cascade" }),
    source: text().notNull(),
    version: integer().notNull(),
    url: text().notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [primaryKey({ columns: [table.paperId, table.source, table.version] })],
)

export const ingestionState = sqliteTable("ingestion_state", {
  source: text().primaryKey(),
  lastSuccessAt: integer("last_success_at"),
  windowStart: integer("window_start"),
  windowEnd: integer("window_end"),
  nextOffset: integer("next_offset").notNull().default(0),
  revision: integer().notNull().default(0),
})

export const topics = sqliteTable("topics", {
  id: text().primaryKey(),
  name: text().notNull(),
})

export const paperTopics = sqliteTable(
  "paper_topics",
  {
    paperId: text("paper_id")
      .notNull()
      .references(() => papers.id, { onDelete: "cascade" }),
    topicId: text("topic_id")
      .notNull()
      .references(() => topics.id),
    score: real().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.paperId, table.topicId] }),
    index("paper_topics_topic_idx").on(table.topicId, table.paperId),
  ],
)

export const paperOpenAlex = sqliteTable(
  "paper_openalex",
  {
    paperId: text("paper_id")
      .primaryKey()
      .references(() => papers.id, { onDelete: "cascade" }),
    workId: text("work_id"),
    nextCheckAt: integer("next_check_at").notNull(),
  },
  (table) => [index("paper_openalex_work_idx").on(table.workId)],
)

export const recentWorksScan = sqliteTable("recent_works_scan", {
  source: text().primaryKey(),
  day: text().notNull(),
  cursor: text(),
})
