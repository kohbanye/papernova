import {
  type AnySQLiteColumn,
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core"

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
  scanDay: text("scan_day"),
  nextCursor: text("next_cursor"),
  revision: integer().notNull().default(0),
})

export const topics = sqliteTable("topics", {
  id: text().primaryKey(),
  name: text().notNull(),
  description: text(),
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

export const users = sqliteTable("users", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  image: text(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
})

export const sessions = sqliteTable(
  "sessions",
  {
    id: text().primaryKey(),
    token: text().notNull().unique(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (table) => [index("sessions_user_idx").on(table.userId)],
)

export const accounts = sqliteTable(
  "accounts",
  {
    id: text().primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: integer("access_token_expires_at", { mode: "timestamp_ms" }),
    refreshTokenExpiresAt: integer("refresh_token_expires_at", { mode: "timestamp_ms" }),
    scope: text(),
    password: text(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    uniqueIndex("accounts_user_provider_idx").on(table.userId, table.providerId),
    uniqueIndex("accounts_provider_account_idx").on(table.providerId, table.accountId),
  ],
)

export const verifications = sqliteTable(
  "verifications",
  {
    id: text().primaryKey(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [index("verifications_identifier_idx").on(table.identifier)],
)

export const authRateLimits = sqliteTable("auth_rate_limits", {
  id: text().primaryKey(),
  key: text().notNull().unique(),
  count: integer().notNull(),
  lastRequest: integer("last_request").notNull(),
})

export const interests = sqliteTable("interests", {
  key: text().primaryKey(),
  label: text().notNull(),
  description: text().notNull(),
  parentKey: text("parent_key").references((): AnySQLiteColumn => interests.key),
  sortOrder: integer("sort_order").notNull().default(0),
  active: integer({ mode: "boolean" }).notNull().default(true),
})

export const userInterests = sqliteTable(
  "user_interests",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    interestKey: text("interest_key")
      .notNull()
      .references(() => interests.key),
  },
  (table) => [primaryKey({ columns: [table.userId, table.interestKey] })],
)

export const interestEmbeddings = sqliteTable(
  "interest_embeddings",
  {
    interestKey: text("interest_key")
      .notNull()
      .references(() => interests.key, { onDelete: "cascade" }),
    model: text().notNull(),
    input: text().notNull(),
    vector: text({ mode: "json" }).$type<number[]>().notNull(),
  },
  (table) => [primaryKey({ columns: [table.interestKey, table.model] })],
)

export const paperEmbeddings = sqliteTable("paper_embeddings", {
  paperId: text("paper_id")
    .primaryKey()
    .references(() => papers.id, { onDelete: "cascade" }),
  model: text().notNull(),
  input: text().notNull(),
  vector: text({ mode: "json" }).$type<number[]>().notNull(),
  catalogVersion: text("catalog_version").notNull(),
  classifiedAt: integer("classified_at").notNull(),
})

export const paperInterests = sqliteTable(
  "paper_interests",
  {
    paperId: text("paper_id")
      .notNull()
      .references(() => paperEmbeddings.paperId, { onDelete: "cascade" }),
    interestKey: text("interest_key")
      .notNull()
      .references(() => interests.key),
    score: real().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.paperId, table.interestKey] }),
    index("paper_interests_interest_idx").on(table.interestKey, table.paperId),
  ],
)

export const interestOpenAlexTopics = sqliteTable(
  "interest_openalex_topics",
  {
    interestKey: text("interest_key")
      .notNull()
      .references(() => interests.key, { onDelete: "cascade" }),
    topicId: text("topic_id")
      .notNull()
      .references(() => topics.id),
  },
  (table) => [primaryKey({ columns: [table.interestKey, table.topicId] })],
)
