import { storedPaperSchema } from "@papernova/contract"
import { interestEmbeddings, interests, userInterests } from "@papernova/db"
import { interestEmbeddingInputSql } from "@papernova/db/interest-embedding-input"
import { embeddingModel, recommendationWindowMs } from "@papernova/domain/recommendations"
import { and, eq, isNull, or, sql } from "drizzle-orm"
import { alias } from "drizzle-orm/sqlite-core"
import { drizzle } from "drizzle-orm/d1"
import type { ForYouReader } from "../application/get-for-you-feed"

type RankedRow = {
  id: string
  title: string
  authors: string
  publishedAt: number
  publicationType: string
  sourceUrl: string
  score: number
  selectedKey: string
  label: string
}

export const createD1ForYouReader = (database: D1Database): ForYouReader => {
  const db = drizzle(database)
  const parent = alias(interests, "parent")
  return {
    readInterests: async (userId) => {
      const [catalog, selections] = await Promise.all([
        db
          .select({
            key: interests.key,
            label: interests.label,
            parentKey: interests.parentKey,
            vector: interestEmbeddings.vector,
          })
          .from(interests)
          .innerJoin(
            interestEmbeddings,
            and(
              eq(interestEmbeddings.interestKey, interests.key),
              eq(interestEmbeddings.model, embeddingModel),
              sql`${interestEmbeddings.input} = ${interestEmbeddingInputSql}`,
            ),
          )
          .leftJoin(parent, eq(parent.key, interests.parentKey))
          .where(
            and(
              eq(interests.active, true),
              or(
                isNull(interests.parentKey),
                and(eq(parent.active, true), isNull(parent.parentKey)),
              ),
            ),
          )
          .orderBy(interests.key),
        db
          .select({ key: userInterests.interestKey })
          .from(userInterests)
          .where(eq(userInterests.userId, userId)),
      ])
      return { catalog, selectedKeys: selections.map(({ key }) => key) }
    },
    readPapers: async ({ matches, limit, since, asOf, after }) => {
      const rows = await db.all<RankedRow>(sql`
        WITH related AS (
          SELECT json_extract(value, '$.key') AS interest_key,
            json_extract(value, '$.selectedKey') AS selectedKey,
            json_extract(value, '$.label') AS label,
            json_extract(value, '$.similarity') AS similarity
          FROM json_each(${JSON.stringify(matches)})
        ),
        matching AS (
          SELECT p.id, p.title, p.authors, p.published_at AS publishedAt,
            p.publication_type AS publicationType, p.source_url AS sourceUrl,
            r.selectedKey, r.label,
            CAST(round(800 * r.similarity + 200.0 * (p.published_at - ${since}) / ${recommendationWindowMs}) AS INTEGER) AS score,
            row_number() OVER (PARTITION BY p.id ORDER BY r.similarity DESC, r.selectedKey, r.interest_key) AS match_order
          FROM related r
          JOIN paper_interests pi ON pi.interest_key = r.interest_key
          JOIN paper_embeddings pe ON pe.paper_id = pi.paper_id
          JOIN papers p ON p.id = pi.paper_id
          WHERE p.published_at BETWEEN ${since} AND ${asOf}
            AND pe.model = ${embeddingModel} AND pe.classified_at <= ${asOf}
        )
        SELECT id, title, authors, publishedAt, publicationType, sourceUrl, score, selectedKey, label
        FROM matching WHERE match_order = 1
        ${after ? sql`AND (score, publishedAt, id) < (${after.score}, ${after.publishedAt}, ${after.id})` : sql``}
        ORDER BY score DESC, publishedAt DESC, id DESC LIMIT ${limit}
      `)
      return rows.map((row) => ({
        ...storedPaperSchema.parse({ ...row, authors: JSON.parse(row.authors) }),
        score: row.score,
        reason: { interestKey: row.selectedKey, label: row.label },
      }))
    },
  }
}
