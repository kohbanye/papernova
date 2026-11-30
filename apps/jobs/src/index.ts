import { createPaperEnrichmentModule } from "./modules/paper-enrichment/module"
import { paperEnrichmentSchedule } from "./modules/paper-enrichment/schedule"
import { runScheduledPaperEnrichment } from "./modules/paper-enrichment/triggers/scheduled"
import { createPaperIngestionModule } from "./modules/paper-ingestion/module"
import { runScheduledPaperIngestion } from "./modules/paper-ingestion/triggers/scheduled"

export default {
  scheduled: async (controller, env) => {
    if (controller.cron === paperEnrichmentSchedule) {
      const apiKey = env.OPENALEX_API_KEY?.trim()
      if (!apiKey) {
        console.warn("openalex_enrichment_skipped: OPENALEX_API_KEY is missing")
        return
      }
      await runScheduledPaperEnrichment(
        controller.scheduledTime,
        createPaperEnrichmentModule(env.DB, apiKey),
      )
      return
    }

    await runScheduledPaperIngestion(controller, createPaperIngestionModule(env.DB))
  },
} satisfies ExportedHandler<{ DB: D1Database; OPENALEX_API_KEY?: string }>
