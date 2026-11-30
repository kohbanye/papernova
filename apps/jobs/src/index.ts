import { createPaperEnrichmentModule } from "./modules/paper-enrichment/module"
import { paperEnrichmentSchedule } from "./modules/paper-enrichment/schedule"
import { runScheduledPaperEnrichment } from "./modules/paper-enrichment/triggers/scheduled"
import {
  createPaperIngestionModule,
  createRecentWorksModule,
} from "./modules/paper-ingestion/module"
import { resolveRecentWorksSource } from "./modules/paper-ingestion/schedules"
import { runScheduledPaperIngestion } from "./modules/paper-ingestion/triggers/scheduled"

export default {
  scheduled: async (controller, env) => {
    const source = resolveRecentWorksSource(controller.cron)
    const apiKey = env.OPENALEX_API_KEY?.trim() ?? ""
    if (source === "openalex" || controller.cron === paperEnrichmentSchedule) {
      if (!apiKey) {
        console.warn("openalex_job_skipped: OPENALEX_API_KEY is missing")
        return
      }
    }
    if (source) {
      const result = await createRecentWorksModule(env.DB, source, apiKey)(controller.scheduledTime)
      console.log(`${source}_ingestion_finished`, result)
      return
    }
    if (controller.cron === paperEnrichmentSchedule) {
      await runScheduledPaperEnrichment(
        controller.scheduledTime,
        createPaperEnrichmentModule(env.DB, apiKey),
      )
      return
    }

    await runScheduledPaperIngestion(controller, createPaperIngestionModule(env.DB))
  },
} satisfies ExportedHandler<{ DB: D1Database; OPENALEX_API_KEY?: string }>
