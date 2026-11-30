import { fetchArxivPapers } from "./arxiv"
import { createArxivStore } from "./arxiv-store"
import { runArxivIngestion } from "./run-arxiv-ingestion"

export default {
  scheduled: async (controller, env) => {
    const reconcile = controller.cron === "15,45 * * * *"
    const checkpointSource = reconcile ? "arxiv-reconciliation" : "arxiv"
    try {
      const result = await runArxivIngestion(
        controller.scheduledTime,
        {
          ...createArxivStore(env.DB, checkpointSource),
          fetchPage: fetchArxivPapers,
          waitBetweenRequests: async () => {
            await new Promise<void>((resolve) => setTimeout(resolve, 3_000))
          },
          now: Date.now,
        },
        reconcile,
      )
      console.log("arxiv_ingestion_finished", { source: checkpointSource, ...result })
    } catch (error) {
      console.error("arxiv_ingestion_failed", {
        source: checkpointSource,
        scheduledTime: controller.scheduledTime,
        error,
      })
      throw error
    }
  },
} satisfies ExportedHandler<{ DB: D1Database }>
