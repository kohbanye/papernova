import { runPaperIngestion, type FetchPaperPage } from "./application/run-paper-ingestion"
import { fetchArxivPapers } from "./infrastructure/arxiv-client"
import { createD1PaperStore } from "./infrastructure/d1-paper-store"
import type { PaperSchedule } from "./schedules"

const sources = {
  arxiv: { fetchPage: fetchArxivPapers, requestIntervalMs: 3_000 },
} satisfies Record<
  PaperSchedule["source"],
  { fetchPage: FetchPaperPage; requestIntervalMs: number }
>

export const createPaperIngestionModule =
  (database: D1Database) => (scheduledTime: number, schedule: PaperSchedule) => {
    const { source, checkpointSource, reconcile } = schedule
    const { fetchPage, requestIntervalMs } = sources[source]

    return runPaperIngestion(
      scheduledTime,
      {
        ...createD1PaperStore(database, source, checkpointSource),
        fetchPage,
        waitBetweenRequests: async () => {
          await new Promise<void>((resolve) => setTimeout(resolve, requestIntervalMs))
        },
        now: Date.now,
      },
      reconcile,
    )
  }
