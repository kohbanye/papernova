import { createPaperIngestionModule } from "./modules/paper-ingestion/module"
import { runScheduledPaperIngestion } from "./modules/paper-ingestion/triggers/scheduled"

export default {
  scheduled: (controller, env) =>
    runScheduledPaperIngestion(controller, createPaperIngestionModule(env.DB)),
} satisfies ExportedHandler<{ DB: D1Database }>
