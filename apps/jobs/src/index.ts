import { createArxivModule } from "./modules/arxiv/module"
import { runScheduledArxivIngestion } from "./modules/arxiv/triggers/scheduled"

export default {
  scheduled: (controller, env) => runScheduledArxivIngestion(controller, createArxivModule(env.DB)),
} satisfies ExportedHandler<{ DB: D1Database }>
