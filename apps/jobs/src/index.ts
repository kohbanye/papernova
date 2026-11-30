import { createPaperEnrichmentModule } from "./modules/paper-enrichment/module"
import { paperEnrichmentSchedule } from "./modules/paper-enrichment/schedule"
import { runScheduledPaperEnrichment } from "./modules/paper-enrichment/triggers/scheduled"
import { createPaperIngestionModule } from "./modules/paper-ingestion/module"
import { resolvePaperSource } from "./modules/paper-ingestion/schedules"
import { runScheduledPaperIngestion } from "./modules/paper-ingestion/triggers/scheduled"

export default {
  scheduled: async ({ cron, scheduledTime }, env) => {
    const apiKey = env.OPENALEX_API_KEY?.trim() ?? ""
    if (cron === paperEnrichmentSchedule) {
      if (!apiKey) {
        console.warn("openalex_job_skipped: OPENALEX_API_KEY is missing")
        return
      }
      await runScheduledPaperEnrichment(scheduledTime, createPaperEnrichmentModule(env.DB, apiKey))
      return
    }

    const source = resolvePaperSource(cron)
    if (source === "openalex" && !apiKey) {
      console.warn("openalex_job_skipped: OPENALEX_API_KEY is missing")
      return
    }
    await runScheduledPaperIngestion(
      scheduledTime,
      source,
      createPaperIngestionModule(env.DB, apiKey),
    )
  },
} satisfies ExportedHandler<{ DB: D1Database; OPENALEX_API_KEY?: string }>
