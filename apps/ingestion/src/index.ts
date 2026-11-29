import { ingestionState, paperIdentifiers, papers, paperVersions } from "@papernova/db"
import { lt } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import { fetchArxivPapers } from "./arxiv"

export default {
  scheduled: async (_controller, env) => {
    const entries = await fetchArxivPapers()
    const db = drizzle(env.DB)
    for (const entry of entries) {
      const paperId = `arxiv:${entry.identifier}`
      const metadata = {
        title: entry.title,
        authors: entry.authors,
        sourceUpdatedAt: entry.updatedAt,
      }
      // D1 applies each batch atomically. A retry can safely resume after any paper.
      await db.batch([
        db
          .insert(papers)
          .values({
            id: paperId,
            ...metadata,
            publishedAt: entry.publishedAt,
            publicationType: "preprint",
            sourceUrl: entry.sourceUrl,
          })
          .onConflictDoUpdate({
            target: papers.id,
            set: metadata,
            setWhere: lt(papers.sourceUpdatedAt, entry.updatedAt),
          }),
        db
          .insert(paperIdentifiers)
          .values({
            paperId,
            scheme: "arxiv",
            value: entry.identifier,
          })
          .onConflictDoNothing(),
        db
          .insert(paperVersions)
          .values({
            paperId,
            source: "arxiv",
            version: entry.version,
            url: `${entry.sourceUrl}v${entry.version}`,
            updatedAt: entry.updatedAt,
          })
          .onConflictDoNothing(),
      ])
    }

    const lastSuccessAt = Date.now()
    await db
      .insert(ingestionState)
      .values({ source: "arxiv", lastSuccessAt })
      .onConflictDoUpdate({
        target: ingestionState.source,
        set: { lastSuccessAt },
        setWhere: lt(ingestionState.lastSuccessAt, lastSuccessAt),
      })
    console.log(`arXiv ingestion processed ${entries.length} entries`)
  },
} satisfies ExportedHandler<{ DB: D1Database }>
