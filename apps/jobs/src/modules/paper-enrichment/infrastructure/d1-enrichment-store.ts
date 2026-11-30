import { paperIdentifiers, paperOpenAlex, papers, paperTopics, topics } from "@papernova/db"
import { and, asc, eq, inArray, isNull, lte, or, sql } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import type { Candidate, PaperEnrichment, PaperLookup } from "../application/enrich-papers"

export const createD1EnrichmentStore = (database: D1Database) => {
  const db = drizzle(database)

  const listCandidates = async (now: number, limit: number): Promise<Candidate[]> => {
    const rows = await db
      .select({
        paperId: papers.id,
        doi: sql<
          string | null
        >`min(case when ${paperIdentifiers.scheme} = 'doi' then ${paperIdentifiers.value} end)`,
        arxiv: sql<
          string | null
        >`min(case when ${paperIdentifiers.scheme} = 'arxiv' then ${paperIdentifiers.value} end)`,
      })
      .from(papers)
      .innerJoin(paperIdentifiers, eq(paperIdentifiers.paperId, papers.id))
      .leftJoin(paperOpenAlex, eq(paperOpenAlex.paperId, papers.id))
      .where(
        and(
          inArray(paperIdentifiers.scheme, ["doi", "arxiv"]),
          or(isNull(paperOpenAlex.nextCheckAt), lte(paperOpenAlex.nextCheckAt, now)),
        ),
      )
      .groupBy(papers.id)
      .orderBy(asc(paperOpenAlex.nextCheckAt), asc(papers.publishedAt), asc(papers.id))
      .limit(limit)

    return rows.map(({ paperId, doi, arxiv }) => {
      const lookups: PaperLookup[] = []
      if (doi) {
        lookups.push({ scheme: "doi", value: doi })
      }
      if (arxiv) {
        lookups.push({ scheme: "arxiv", value: arxiv })
      }
      return { paperId, lookups }
    })
  }

  const saveEnrichment = async (
    paperId: string,
    enrichment: PaperEnrichment | null,
    nextCheckAt: number,
  ) => {
    const state = db
      .insert(paperOpenAlex)
      .values({ paperId, workId: enrichment?.workId ?? null, nextCheckAt })
      .onConflictDoUpdate({
        target: paperOpenAlex.paperId,
        set: enrichment ? { workId: enrichment.workId, nextCheckAt } : { nextCheckAt },
      })

    if (!enrichment) {
      await state
      return
    }

    const removeOldTopics = db.delete(paperTopics).where(eq(paperTopics.paperId, paperId))
    if (!enrichment.topics.length) {
      await db.batch([removeOldTopics, state])
      return
    }

    await db.batch([
      db
        .insert(topics)
        .values(enrichment.topics.map(({ id, name }) => ({ id, name })))
        .onConflictDoUpdate({ target: topics.id, set: { name: sql`excluded.name` } }),
      removeOldTopics,
      db
        .insert(paperTopics)
        .values(enrichment.topics.map(({ id, score }) => ({ paperId, topicId: id, score }))),
      state,
    ])
  }

  return { listCandidates, saveEnrichment }
}
