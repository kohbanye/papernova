import { runArxivIngestion, type ArxivCheckpointSource } from "./application/run-arxiv-ingestion"
import { fetchArxivPapers } from "./infrastructure/arxiv-client"
import { createD1ArxivStore } from "./infrastructure/d1-arxiv-store"

export const createArxivModule =
  (database: D1Database) => (scheduledTime: number, checkpointSource: ArxivCheckpointSource) =>
    runArxivIngestion(
      scheduledTime,
      {
        ...createD1ArxivStore(database, checkpointSource),
        fetchPage: fetchArxivPapers,
        waitBetweenRequests: async () => {
          await new Promise<void>((resolve) => setTimeout(resolve, 3_000))
        },
        now: Date.now,
      },
      checkpointSource === "arxiv-reconciliation",
    )
