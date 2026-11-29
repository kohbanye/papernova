import { papers } from "@papernova/db"
import { and, desc, eq, lt, or } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import type { LatestPaperReader } from "../application/get-latest-feed"

export const createD1LatestPaperReader =
  (database: D1Database): LatestPaperReader =>
  ({ limit, after }) => {
    const db = drizzle(database)
    return db
      .select({
        id: papers.id,
        title: papers.title,
        authors: papers.authors,
        publishedAt: papers.publishedAt,
        publicationType: papers.publicationType,
        sourceUrl: papers.sourceUrl,
      })
      .from(papers)
      .where(
        after &&
          or(
            lt(papers.publishedAt, after.publishedAt),
            and(eq(papers.publishedAt, after.publishedAt), lt(papers.id, after.id)),
          ),
      )
      .orderBy(desc(papers.publishedAt), desc(papers.id))
      .limit(limit)
  }
