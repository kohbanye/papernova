const minute = 60_000
const day = 24 * 60 * minute
const pageSize = 50
const maxPages = 3

export type ArxivCheckpointSource = "arxiv" | "arxiv-reconciliation"

export type ArxivCheckpoint = {
  windowStart: number | null
  windowEnd: number | null
  nextOffset: number
  revision: number
  lastSuccessAt: number | null
}

export type ArxivPageRequest = {
  start: number
  end: number
  offset: number
  limit: number
}

export type ArxivEntry = {
  identifier: string
  version: number
  title: string
  authors: string[]
  publishedAt: number
  updatedAt: number
  sourceUrl: string
}

export type FetchArxivPage = (
  request: ArxivPageRequest,
) => Promise<{ entries: ArxivEntry[]; hasMore: boolean }>

type Dependencies = {
  readCheckpoint: () => Promise<ArxivCheckpoint>
  fetchPage: FetchArxivPage
  saveEntries: (entries: ArxivEntry[]) => Promise<void>
  advanceCheckpoint: (checkpoint: ArxivCheckpoint) => Promise<boolean>
  waitBetweenRequests: () => Promise<void>
  now: () => number
}

export const runArxivIngestion = async (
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
    const request: ArxivPageRequest = { start, end, offset: checkpoint.nextOffset, limit: pageSize }
    const result = await dependencies.fetchPage(request)
    await dependencies.saveEntries(result.entries)

    const nextCheckpoint: ArxivCheckpoint = result.hasMore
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
