import { z } from "zod"
import {
  interestEmbeddings,
  interests,
  paperEmbeddings,
  paperInterests,
  papers,
} from "@papernova/db"
import { interestEmbeddingInputSql } from "@papernova/db/interest-embedding-input"
import { embeddingModel } from "@papernova/domain/recommendations"
import { and, asc, eq, isNull, or, sql } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import type { ClassificationStore } from "../application/classify-papers"

const paperBatchSize = 32

export const createD1ClassificationStore = (database: D1Database): ClassificationStore => {
  const db = drizzle(database)
  const parents = db.$with("active_interest_parents").as(
    db
      .select({ id: interests.id })
      .from(interests)
      .where(and(eq(interests.active, true), isNull(interests.parentId))),
  )
  return {
    readCatalog: () =>
      db
        .with(parents)
        .select({
          id: interests.id,
          key: interests.key,
          label: interests.label,
          parentId: interests.parentId,
          input: interestEmbeddingInputSql,
          embedding: { input: interestEmbeddings.input, vector: interestEmbeddings.vector },
        })
        .from(interests)
        .leftJoin(parents, eq(parents.id, interests.parentId))
        .leftJoin(
          interestEmbeddings,
          and(
            eq(interestEmbeddings.interestId, interests.id),
            eq(interestEmbeddings.model, embeddingModel),
          ),
        )
        .where(
          and(
            eq(interests.active, true),
            or(isNull(interests.parentId), sql`${parents.id} is not null`),
          ),
        )
        .orderBy(asc(interests.id))
        .all(),
    saveInterestEmbeddings: async (entries) => {
      await db
        .insert(interestEmbeddings)
        .values(entries.map((entry) => ({ ...entry, model: embeddingModel })))
        .onConflictDoUpdate({
          target: [interestEmbeddings.interestId, interestEmbeddings.model],
          set: { input: sql`excluded.input`, vector: sql`excluded.vector` },
        })
    },
    readPending: async ({ since, until, catalogVersion }) => {
      const rows = await db.all<{ paperId: string; input: string; vector: string | null }>(sql`
        WITH current_inputs AS (
          SELECT p.id AS paperId, p.published_at AS publishedAt, e.model,
            e.input AS previousInput, e.vector AS previousVector, e.catalog_version AS catalogVersion,
            p.title || COALESCE((
              SELECT char(10) || group_concat(name, ', ') FROM (
                SELECT json_extract(topic.value, '$.name') AS name
                FROM json_each(oa.topics) topic
                ORDER BY json_extract(topic.value, '$.score') DESC, json_extract(topic.value, '$.id')
                LIMIT 3
              )
            ), '') AS input
          FROM papers p
          LEFT JOIN paper_openalex oa ON oa.paper_id = p.id
          LEFT JOIN paper_embeddings e ON e.paper_id = p.id
          WHERE p.published_at BETWEEN ${since} AND ${until}
        )
        SELECT paperId, input,
          CASE WHEN model = ${embeddingModel} AND input = previousInput THEN previousVector END AS vector
        FROM current_inputs
        WHERE model IS NULL OR model <> ${embeddingModel} OR input <> previousInput
          OR catalogVersion <> ${catalogVersion}
        ORDER BY publishedAt DESC, paperId DESC LIMIT ${paperBatchSize}
      `)
      return rows.map(({ paperId, input, vector }) => ({
        paperId,
        input,
        vector: vector === null ? null : z.array(z.number()).parse(JSON.parse(vector)),
      }))
    },
    saveClassification: async (paper, assignments) => {
      const values = { ...paper, model: embeddingModel }
      const updateEmbedding = db.insert(paperEmbeddings).values(values).onConflictDoUpdate({
        target: paperEmbeddings.paperId,
        set: values,
      })
      const removeLabels = db
        .delete(paperInterests)
        .where(eq(paperInterests.paperId, paper.paperId))
      if (!assignments.length) {
        await db.batch([updateEmbedding, removeLabels])
        return
      }
      await db.batch([
        updateEmbedding,
        removeLabels,
        db.insert(paperInterests).values(
          assignments.map(({ interestId, score }) => ({
            paperId: paper.paperId,
            interestId,
            score,
          })),
        ),
      ])
    },
    prune: async (since) => {
      await db.delete(paperEmbeddings).where(sql`${paperEmbeddings.paperId} in (
        select p.id from ${papers} p join paper_embeddings e on e.paper_id = p.id
        where p.published_at < ${since} limit ${paperBatchSize}
      )`)
    },
  }
}
