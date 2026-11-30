import { runPreprintIngestion, type FetchPreprintPage } from "./application/run-preprint-ingestion"
import { fetchArxivPapers } from "./infrastructure/arxiv-client"
import { createD1PreprintStore } from "./infrastructure/d1-preprint-store"
import type { PreprintSchedule } from "./schedules"

const sources = {
  arxiv: { fetchPage: fetchArxivPapers, requestIntervalMs: 3_000 },
} satisfies Record<
  PreprintSchedule["source"],
  { fetchPage: FetchPreprintPage; requestIntervalMs: number }
>

export const createPreprintIngestionModule =
  (database: D1Database) => (scheduledTime: number, schedule: PreprintSchedule) => {
    const { source, checkpointSource, reconcile } = schedule
    const { fetchPage, requestIntervalMs } = sources[source]

    return runPreprintIngestion(
      scheduledTime,
      {
        ...createD1PreprintStore(database, source, checkpointSource),
        fetchPage,
        waitBetweenRequests: async () => {
          await new Promise<void>((resolve) => setTimeout(resolve, requestIntervalMs))
        },
        now: Date.now,
      },
      reconcile,
    )
  }
