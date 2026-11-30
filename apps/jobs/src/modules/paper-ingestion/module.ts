import { createD1RecentWorksStore } from "./infrastructure/d1-recent-works-store"
import { createOpenAlexWorksClient } from "./infrastructure/openalex-works-client"
import {
  ingestRecentWorks,
  runPaperIngestion,
  type FetchPaperPage,
} from "./application/run-paper-ingestion"
import { fetchArxivPapers } from "./infrastructure/arxiv-client"
import { createD1PaperStore } from "./infrastructure/d1-paper-store"
import { createRxivClient } from "./infrastructure/rxiv-client"
import type { PaperSchedule, RecentWorksSource } from "./schedules"

const sources = {
  arxiv: { fetchPage: fetchArxivPapers, requestIntervalMs: 3_000 },
} satisfies Record<
  PaperSchedule["source"],
  { fetchPage: FetchPaperPage; requestIntervalMs: number }
>

export const createPaperIngestionModule =
  (database: D1Database) => (scheduledTime: number, schedule: PaperSchedule) => {
    const { source, checkpointSource } = schedule
    const { fetchPage, requestIntervalMs } = sources[source]

    return runPaperIngestion(scheduledTime, {
      ...createD1PaperStore(database, source, checkpointSource),
      fetchPage,
      waitBetweenRequests: async () => {
        await new Promise<void>((resolve) => setTimeout(resolve, requestIntervalMs))
      },
      now: Date.now,
    })
  }

export const createRecentWorksModule =
  (database: D1Database, source: RecentWorksSource, apiKey: string) => (scheduledTime: number) =>
    ingestRecentWorks(
      scheduledTime,
      {
        ...createD1RecentWorksStore(database, source),
        fetchPage:
          source === "openalex" ? createOpenAlexWorksClient(apiKey) : createRxivClient(source),
      },
      source !== "openalex",
    )
