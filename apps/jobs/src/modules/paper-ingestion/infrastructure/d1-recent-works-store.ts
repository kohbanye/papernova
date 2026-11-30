import { storedPaperSchema } from "@papernova/contract"
import { paperIdentifiers, paperOpenAlex, papers, recentWorksScan } from "@papernova/db"
import { and, eq, inArray, lt, or } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import type { WorkEntry } from "../application/ingest-recent-works"

const source = "openalex"
const batchSize = 10

const identifiersOf = ({ workId, doi, arxivId }: WorkEntry) => [
  { scheme: source, value: workId },
  ...(doi ? [{ scheme: "doi", value: doi }] : []),
  ...(arxivId ? [{ scheme: "arxiv", value: arxivId }] : []),
]

const identifierKey = ({ scheme, value }: { scheme: string; value: string }) => `${scheme}:${value}`

export const createD1RecentWorksStore = (database: D1Database) => {
  const db = drizzle(database)

  const readCursor = async (day: string) => {
    const [scan] = await db
      .select()
      .from(recentWorksScan)
      .where(and(eq(recentWorksScan.source, source), eq(recentWorksScan.day, day)))
    return scan?.cursor
  }

  const saveCursor = async (day: string, previous: string | undefined, cursor: string | null) => {
    await db
      .insert(recentWorksScan)
      .values({ source, day, cursor })
      .onConflictDoUpdate({
        target: recentWorksScan.source,
        set: { day, cursor },
        setWhere:
          previous === undefined
            ? lt(recentWorksScan.day, day)
            : and(eq(recentWorksScan.day, day), eq(recentWorksScan.cursor, previous)),
      })
  }

  const saveEntries = async (entries: WorkEntry[]) => {
    for (let offset = 0; offset < entries.length; offset += batchSize) {
      const batch = entries.slice(offset, offset + batchSize)
      const identifiers = batch.flatMap(identifiersOf)
      const [existing, enriched] = await db.batch([
        db
          .select()
          .from(paperIdentifiers)
          .where(
            or(
              ...identifiers.map(({ scheme, value }) =>
                and(eq(paperIdentifiers.scheme, scheme), eq(paperIdentifiers.value, value)),
              ),
            ),
          ),
        db
          .select({ paperId: paperOpenAlex.paperId, value: paperOpenAlex.workId })
          .from(paperOpenAlex)
          .where(
            inArray(
              paperOpenAlex.workId,
              batch.map(({ workId }) => workId),
            ),
          ),
      ])
      const owners = new Map<string, Set<string>>()
      const remember = (key: string, paperId: string) => {
        const ids = owners.get(key) ?? new Set<string>()
        ids.add(paperId)
        owners.set(key, ids)
      }
      for (const identifier of existing) {
        remember(identifierKey(identifier), identifier.paperId)
      }
      for (const { value, paperId } of enriched) {
        if (value) {
          remember(identifierKey({ scheme: source, value }), paperId)
        }
      }

      const records = batch.flatMap((entry) => {
        const aliases = identifiersOf(entry)
        const known = new Set(
          aliases.flatMap((alias) => [...(owners.get(identifierKey(alias)) ?? [])]),
        )
        // A conflict requires an explicit merge policy before either paper can be changed.
        if (known.size > 1) {
          return []
        }
        const [existingId] = known
        const id =
          existingId ??
          (entry.arxivId ? `arxiv:${entry.arxivId}` : `openalex:${entry.workId.split("/").at(-1)}`)
        const paper = storedPaperSchema.parse({ ...entry, id })
        for (const alias of aliases) {
          remember(identifierKey(alias), id)
        }
        return [{ paper: { ...paper, sourceUpdatedAt: entry.updatedAt }, aliases }]
      })

      if (records.length) {
        await db.batch([
          db
            .insert(papers)
            .values(records.map(({ paper }) => paper))
            .onConflictDoNothing(),
          db
            .insert(paperIdentifiers)
            .values(
              records.flatMap(({ paper, aliases }) =>
                aliases.map((alias) => ({ ...alias, paperId: paper.id })),
              ),
            )
            .onConflictDoNothing(),
        ])
      }
    }
  }

  return { readCursor, saveCursor, saveEntries }
}
