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

export type PreprintPageRequest = {
  start: number
  end: number
  offset: number
  limit: number
}

export type PreprintEntry = {
  identifier: string
  version: number
  title: string
  authors: string[]
  publishedAt: number
  updatedAt: number
  sourceUrl: string
  versionUrl: string
}

export type FetchPreprintPage = (
  request: PreprintPageRequest,
) => Promise<{ entries: PreprintEntry[]; hasMore: boolean }>

type Dependencies = {
  readCheckpoint: () => Promise<IngestionCheckpoint>
  fetchPage: FetchPreprintPage
  saveEntries: (entries: PreprintEntry[]) => Promise<void>
  advanceCheckpoint: (checkpoint: IngestionCheckpoint) => Promise<boolean>
  waitBetweenRequests: () => Promise<void>
  now: () => number
}

export const runPreprintIngestion = async (
  scheduledTime: number,
  dependencies: Dependencies,
  reconcile = false,
) => {
  const cutoff = Math.floor((scheduledTime - 30 * minute) / minute) * minute
  let checkpoint = await dependencies.readCheckpoint()
  let processed = 0

  for (let page = 0; page < maxPages; page += 1) {
    if (
      reconcile &&
      checkpoint.windowEnd === null &&
      scheduledTime < (checkpoint.lastSuccessAt ?? 0) + day
    ) {
      break
    }
    const start = checkpoint.windowStart ?? cutoff - (reconcile ? 7 * day : day)
    const end = checkpoint.windowEnd ?? (reconcile ? cutoff : Math.min(cutoff, start + day))
    if (start >= end) {
      break
    }

    if (page > 0) {
      await dependencies.waitBetweenRequests()
    }
    const request: PreprintPageRequest = {
      start,
      end,
      offset: checkpoint.nextOffset,
      limit: pageSize,
    }
    const result = await dependencies.fetchPage(request)
    await dependencies.saveEntries(result.entries)

    const nextCheckpoint: IngestionCheckpoint = result.hasMore
      ? {
          ...checkpoint,
          windowStart: start,
          windowEnd: end,
          nextOffset: request.offset + result.entries.length,
        }
      : {
          ...checkpoint,
          windowStart: reconcile ? null : end,
          windowEnd: null,
          nextOffset: 0,
          lastSuccessAt: dependencies.now(),
        }

    if (!(await dependencies.advanceCheckpoint(nextCheckpoint))) {
      checkpoint = await dependencies.readCheckpoint()
      break
    }
    checkpoint = { ...nextCheckpoint, revision: nextCheckpoint.revision + 1 }
    processed += result.entries.length
  }

  return {
    processed,
    nextOffset: checkpoint.nextOffset,
    lastSuccessAt: checkpoint.lastSuccessAt,
    backlogMinutes: reconcile
      ? null
      : Math.max(0, (cutoff - (checkpoint.windowStart ?? cutoff - day)) / minute),
  }
}
