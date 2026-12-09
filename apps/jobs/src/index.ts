import { createPaperClassificationModule } from "./modules/paper-classification/module"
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
      const minute = new Date(scheduledTime).getUTCMinutes()
      const classify = minute === 7 || minute === 37
      const runs = await Promise.allSettled([
        apiKey
          ? runScheduledPaperEnrichment(scheduledTime, createPaperEnrichmentModule(env.DB, apiKey))
          : Promise.resolve(console.warn("openalex_job_skipped: OPENALEX_API_KEY is missing")),
        classify
          ? createPaperClassificationModule(
              env.DB,
              env.AI,
            )(scheduledTime).then((result) => console.log("paper_classification_completed", result))
          : Promise.resolve(),
      ])
      const failures = runs.flatMap((run) => (run.status === "rejected" ? [run.reason] : []))
      if (failures.length) {
        throw new AggregateError(failures, "Scheduled paper processing failed")
      }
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
} satisfies ExportedHandler<{ DB: D1Database; AI: Ai; OPENALEX_API_KEY?: string }>
