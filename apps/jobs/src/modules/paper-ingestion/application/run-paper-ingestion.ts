import type { Paper } from "@papernova/domain/paper"

const minute = 60_000
const day = 24 * 60 * minute
const pageSize = 50
const maxPages = 3

export type IngestionCheckpoint = {
  windowStart: number | null
  windowEnd: number | null
  nextOffset: number
  revision: number
  lastSuccessAt: number | null
}

export type PaperPageRequest = {
  start: number
  end: number
  offset: number
  limit: number
}

export type PaperEntry = Omit<Paper, "id"> & {
  identifier: string
  version: number
  updatedAt: number
  versionUrl: string
}

export type FetchPaperPage = (
  request: PaperPageRequest,
) => Promise<{ entries: PaperEntry[]; hasMore: boolean }>

type Dependencies = {
  readCheckpoint: () => Promise<IngestionCheckpoint>
  fetchPage: FetchPaperPage
  saveEntries: (entries: PaperEntry[]) => Promise<void>
  advanceCheckpoint: (checkpoint: IngestionCheckpoint) => Promise<boolean>
  waitBetweenRequests: () => Promise<void>
  now: () => number
}

export const runPaperIngestion = async (scheduledTime: number, dependencies: Dependencies) => {
  const cutoff = Math.floor((scheduledTime - 30 * minute) / minute) * minute
  let checkpoint = await dependencies.readCheckpoint()
  let processed = 0

  for (let pageIndex = 0; pageIndex < maxPages; pageIndex += 1) {
    const start = checkpoint.windowStart ?? cutoff - day
    const end = checkpoint.windowEnd ?? Math.min(cutoff, start + day)
    if (start >= end) {
      break
    }

    if (checkpoint.windowEnd === null) {
      // Keep the same bounds if the first fetch or save fails.
      const openedWindow = { ...checkpoint, windowStart: start, windowEnd: end }
      if (!(await dependencies.advanceCheckpoint(openedWindow))) {
        checkpoint = await dependencies.readCheckpoint()
        break
      }
      checkpoint = { ...openedWindow, revision: openedWindow.revision + 1 }
    }

    if (pageIndex > 0) {
      await dependencies.waitBetweenRequests()
    }
    const request: PaperPageRequest = {
      start,
      end,
      offset: checkpoint.nextOffset,
      limit: pageSize,
    }
    const result = await ingestPage(
      () => dependencies.fetchPage(request),
      dependencies.saveEntries,
      async (page) => {
        const nextCheckpoint: IngestionCheckpoint = page.hasMore
          ? {
              ...checkpoint,
              nextOffset: request.offset + page.entries.length,
            }
          : {
              ...checkpoint,
              windowStart: end,
              windowEnd: null,
              nextOffset: 0,
              lastSuccessAt: dependencies.now(),
            }

        const advanced = await dependencies.advanceCheckpoint(nextCheckpoint)
        return { advanced, nextCheckpoint }
      },
    )
    if (!result.checkpoint.advanced) {
      checkpoint = await dependencies.readCheckpoint()
      break
    }
    const { nextCheckpoint } = result.checkpoint
    checkpoint = { ...nextCheckpoint, revision: nextCheckpoint.revision + 1 }
    processed += result.page.entries.length
  }

  return {
    processed,
    nextOffset: checkpoint.nextOffset,
    lastSuccessAt: checkpoint.lastSuccessAt,
    backlogMinutes: Math.max(0, (cutoff - (checkpoint.windowStart ?? cutoff - day)) / minute),
  }
}

export type WorkEntry = Omit<Paper, "id"> & {
  sourceVersion?: { number: number; url: string }
  arxivId: string | null
  updatedAt: number
} & ({ workId: string; doi: string | null } | { workId?: never; doi: string })

export type WorksPage = { entries: WorkEntry[]; nextCursor: string | null }

type DailyScanDependencies = {
  readCursor: (day: string) => Promise<string | null | undefined>
  fetchPage: (from: string, through: string, cursor: string) => Promise<WorksPage>
  saveEntries: (entries: WorkEntry[]) => Promise<void>
  saveCursor: (
    day: string,
    previous: string | null | undefined,
    cursor: string | null,
  ) => Promise<void>
}

const date = (time: number) => new Date(time).toISOString().slice(0, 10)

export const ingestRecentWorks = async (
  scheduledTime: number,
  dependencies: DailyScanDependencies,
  repeatCompleted = false,
) => {
  const scanDay = date(scheduledTime)
  const cursor = await dependencies.readCursor(scanDay)
  if (cursor === null && !repeatCompleted) {
    return { processed: 0, complete: true }
  }

  // Revisit recent publication dates every day to pick up late indexing.
  const { page } = await ingestPage(
    () => dependencies.fetchPage(date(scheduledTime - 2 * day), scanDay, cursor ?? "*"),
    dependencies.saveEntries,
    ({ nextCursor }) => dependencies.saveCursor(scanDay, cursor, nextCursor),
  )

  return { processed: page.entries.length, complete: page.nextCursor === null }
}

const ingestPage = async <Entry, Page extends { entries: Entry[] }, Checkpoint>(
  fetchPage: () => Promise<Page>,
  saveEntries: (entries: Entry[]) => Promise<void>,
  saveCheckpoint: (page: Page) => Promise<Checkpoint>,
) => {
  const page = await fetchPage()
  await saveEntries(page.entries)
  const checkpoint = await saveCheckpoint(page)
  return { page, checkpoint }
}
