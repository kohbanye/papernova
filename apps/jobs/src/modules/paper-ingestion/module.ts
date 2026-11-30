import { runPaperIngestion } from "./application/run-paper-ingestion"
import { fetchArxivPapers } from "./infrastructure/arxiv-client"
import { createArxivIngestionAdapter } from "./infrastructure/arxiv-ingestion-adapter"
import { createD1PaperStore } from "./infrastructure/d1-paper-store"
import { createD1RecentWorksStore } from "./infrastructure/d1-recent-works-store"
import { createOpenAlexWorksClient } from "./infrastructure/openalex-works-client"
import { createRecentWorksIngestionAdapter } from "./infrastructure/recent-works-ingestion-adapter"
import { createRxivClient } from "./infrastructure/rxiv-client"
import type { PaperSource } from "./schedules"

export const createPaperIngestionModule =
  (database: D1Database, apiKey: string) => async (scheduledTime: number, source: PaperSource) => {
    if (source === "arxiv") {
      return runPaperIngestion(
        await createArxivIngestionAdapter(scheduledTime, {
          ...createD1PaperStore(database, source, source),
          fetchPage: fetchArxivPapers,
          waitBetweenRequests: async () => {
            await new Promise<void>((resolve) => setTimeout(resolve, 3_000))
          },
          now: Date.now,
        }),
      )
    }

    return runPaperIngestion(
      await createRecentWorksIngestionAdapter(
        scheduledTime,
        {
          ...createD1RecentWorksStore(database, source),
          fetchPage:
            source === "openalex" ? createOpenAlexWorksClient(apiKey) : createRxivClient(source),
        },
        source !== "openalex",
      ),
    )
  }
