import type { IngestionAdapter } from "../application/run-paper-ingestion"
import type { FetchPaperPage, IngestionCheckpoint, PaperEntry } from "./ingestion-types"

const minute = 60_000
const day = 24 * 60 * minute

type Dependencies = {
  readCheckpoint: () => Promise<IngestionCheckpoint>
  fetchPage: FetchPaperPage
  saveEntries: (entries: PaperEntry[]) => Promise<void>
  advanceCheckpoint: (checkpoint: IngestionCheckpoint) => Promise<boolean>
  waitBetweenRequests: () => Promise<void>
  now: () => number
}

type Progress = {
  nextOffset: number
  lastSuccessAt: number | null
  backlogMinutes: number
}

export const createArxivIngestionAdapter = async (
  scheduledTime: number,
  dependencies: Dependencies,
): Promise<IngestionAdapter<PaperEntry, Progress>> => {
  const cutoff = Math.floor((scheduledTime - 30 * minute) / minute) * minute
  let checkpoint = await dependencies.readCheckpoint()
  let fetched = false

  const advance = async (next: IngestionCheckpoint) => {
    if (!(await dependencies.advanceCheckpoint(next))) {
      checkpoint = await dependencies.readCheckpoint()
      return false
    }
    checkpoint = { ...next, revision: next.revision + 1 }
    return true
  }

  return {
    maxPages: 3,
    saveEntries: dependencies.saveEntries,
    nextPage: async () => {
      const start = checkpoint.windowStart ?? cutoff - day
      const end = checkpoint.windowEnd ?? Math.min(cutoff, start + day)
      if (start >= end) {
        return null
      }

      // Keep the original window if the first fetch or save fails.
      if (
        checkpoint.windowEnd === null &&
        !(await advance({ ...checkpoint, windowStart: start, windowEnd: end }))
      ) {
        return null
      }
      if (fetched) {
        await dependencies.waitBetweenRequests()
      }
      const { entries, hasMore } = await dependencies.fetchPage({
        start,
        end,
        offset: checkpoint.nextOffset,
        limit: 50,
      })
      fetched = true
      return {
        entries,
        commit: () =>
          advance(
            hasMore
              ? { ...checkpoint, nextOffset: checkpoint.nextOffset + entries.length }
              : {
                  ...checkpoint,
                  windowStart: end,
                  windowEnd: null,
                  nextOffset: 0,
                  lastSuccessAt: dependencies.now(),
                },
          ),
      }
    },
    progress: () => ({
      nextOffset: checkpoint.nextOffset,
      lastSuccessAt: checkpoint.lastSuccessAt,
      backlogMinutes: Math.max(0, (cutoff - (checkpoint.windowStart ?? cutoff - day)) / minute),
    }),
  }
}
