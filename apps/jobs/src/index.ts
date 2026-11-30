import { createPreprintIngestionModule } from "./modules/preprint-ingestion/module"
import { runScheduledPreprintIngestion } from "./modules/preprint-ingestion/triggers/scheduled"

export default {
  scheduled: (controller, env) =>
    runScheduledPreprintIngestion(controller, createPreprintIngestionModule(env.DB)),
} satisfies ExportedHandler<{ DB: D1Database }>
