import { ingestionState, paperIdentifiers, papers, paperVersions } from "@papernova/db"
import { storedPaperSchema } from "@papernova/contract"
import { and, eq, inArray, sql } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import { type IngestionCheckpoint, type PaperEntry } from "../application/run-paper-ingestion"

const batchSize = 14

export const createD1PaperStore = (
  binding: D1Database,
  source: string,
  checkpointSource: string,
) => {
  const db = drizzle(binding)

  const readCheckpoint = async (): Promise<IngestionCheckpoint> => {
    await db.insert(ingestionState).values({ source: checkpointSource }).onConflictDoNothing()
    const [checkpoint] = await db
      .select()
      .from(ingestionState)
      .where(eq(ingestionState.source, checkpointSource))
    return checkpoint
  }

  const advanceCheckpoint = async ({ revision, ...checkpoint }: IngestionCheckpoint) => {
    const result = await db
      .update(ingestionState)
      .set({ ...checkpoint, revision: revision + 1 })
      .where(
        and(eq(ingestionState.source, checkpointSource), eq(ingestionState.revision, revision)),
      )
      .returning({ revision: ingestionState.revision })
    return result.length === 1
  }

  const saveEntries = async (entries: PaperEntry[]) => {
    if (!entries.length) {
      return
    }
    const identifiers = await db
      .select()
      .from(paperIdentifiers)
      .where(
        and(
          eq(paperIdentifiers.scheme, source),
          inArray(
            paperIdentifiers.value,
            entries.map(({ identifier }) => identifier),
          ),
        ),
      )
    const paperIds = new Map(identifiers.map(({ value, paperId }) => [value, paperId]))
    const records = entries.map((entry) => ({
      ...entry,
      paper: storedPaperSchema.parse({
        id: paperIds.get(entry.identifier) ?? `${source}:${entry.identifier}`,
        title: entry.title,
        authors: entry.authors,
        publishedAt: entry.publishedAt,
        publicationType: entry.publicationType,
        sourceUrl: entry.sourceUrl,
      }),
    }))

    // Each batch fits D1's bound-parameter limit. A failed page can replay committed batches.
    for (let offset = 0; offset < records.length; offset += batchSize) {
      const batch = records.slice(offset, offset + batchSize)
      await db.batch([
        db
          .insert(papers)
          .values(batch.map(({ paper, updatedAt }) => ({ ...paper, sourceUpdatedAt: updatedAt })))
          .onConflictDoUpdate({
            target: papers.id,
            set: {
              title: sql`excluded.title`,
              authors: sql`excluded.authors`,
              sourceUpdatedAt: sql`excluded.source_updated_at`,
            },
            setWhere: sql`${papers.sourceUpdatedAt} < excluded.source_updated_at`,
          }),
        db
          .insert(paperIdentifiers)
          .values(
            batch.map(({ paper, identifier }) => ({
              paperId: paper.id,
              scheme: source,
              value: identifier,
            })),
          )
          .onConflictDoNothing(),
        db
          .insert(paperVersions)
          .values(
            batch.map(({ paper, version, versionUrl, updatedAt }) => ({
              paperId: paper.id,
              source,
              version,
              url: versionUrl,
              updatedAt,
            })),
          )
          .onConflictDoNothing(),
      ])
    }
  }

  return { readCheckpoint, advanceCheckpoint, saveEntries }
}
