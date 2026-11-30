import { storedPaperSchema } from "@papernova/contract"
import {
  paperIdentifiers,
  paperOpenAlex,
  papers,
  paperVersions,
  ingestionState,
} from "@papernova/db"
import { and, eq, inArray, isNull, lt, or } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import type { WorkEntry } from "./ingestion-types"

const batchSize = 10

const identifiersOf = ({ workId, doi, arxivId }: WorkEntry) => [
  ...(workId ? [{ scheme: "openalex", value: workId }] : []),
  ...(doi ? [{ scheme: "doi", value: doi }] : []),
  ...(arxivId ? [{ scheme: "arxiv", value: arxivId }] : []),
]

const identifierKey = ({ scheme, value }: { scheme: string; value: string }) => `${scheme}:${value}`

export const createD1RecentWorksStore = (database: D1Database, source: string) => {
  const db = drizzle(database)

  const readCursor = async (day: string) => {
    const [scan] = await db
      .select({ cursor: ingestionState.nextCursor })
      .from(ingestionState)
      .where(and(eq(ingestionState.source, source), eq(ingestionState.scanDay, day)))
    return scan?.cursor
  }

  const saveCursor = async (
    day: string,
    previous: string | null | undefined,
    cursor: string | null,
  ) => {
    await db
      .insert(ingestionState)
      .values({ source, scanDay: day, nextCursor: cursor })
      .onConflictDoUpdate({
        target: ingestionState.source,
        set: { scanDay: day, nextCursor: cursor },
        setWhere:
          previous === undefined
            ? or(isNull(ingestionState.scanDay), lt(ingestionState.scanDay, day))
            : and(
                eq(ingestionState.scanDay, day),
                previous === null
                  ? isNull(ingestionState.nextCursor)
                  : eq(ingestionState.nextCursor, previous),
              ),
      })
  }

  const saveEntries = async (entries: WorkEntry[]) => {
    for (let offset = 0; offset < entries.length; offset += batchSize) {
      const batch = entries.slice(offset, offset + batchSize)
      const identifiers = batch.flatMap(identifiersOf)
      const existing = await db
        .select()
        .from(paperIdentifiers)
        .where(
          or(
            ...identifiers.map(({ scheme, value }) =>
              and(eq(paperIdentifiers.scheme, scheme), eq(paperIdentifiers.value, value)),
            ),
          ),
        )
      const workIds = batch.flatMap(({ workId }) => (workId ? [workId] : []))
      const enriched = workIds.length
        ? await db
            .select({ paperId: paperOpenAlex.paperId, value: paperOpenAlex.workId })
            .from(paperOpenAlex)
            .where(inArray(paperOpenAlex.workId, workIds))
        : []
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
          remember(identifierKey({ scheme: "openalex", value }), paperId)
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
          (entry.arxivId
            ? `arxiv:${entry.arxivId}`
            : entry.doi
              ? `doi:${entry.doi}`
              : `openalex:${entry.workId?.split("/").at(-1)}`)
        const paper = storedPaperSchema.parse({ ...entry, id })
        for (const alias of aliases) {
          remember(identifierKey(alias), id)
        }
        return [
          {
            paper: { ...paper, sourceUpdatedAt: entry.updatedAt },
            aliases,
            version: entry.sourceVersion
              ? {
                  paperId: id,
                  source,
                  version: entry.sourceVersion.number,
                  url: entry.sourceVersion.url,
                  updatedAt: entry.updatedAt,
                }
              : null,
          },
        ]
      })

      if (records.length) {
        const versions = records.flatMap(({ version }) => (version ? [version] : []))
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
          ...(versions.length
            ? [db.insert(paperVersions).values(versions).onConflictDoNothing()]
            : []),
        ])
      }
    }
  }

  return { readCursor, saveCursor, saveEntries }
}
