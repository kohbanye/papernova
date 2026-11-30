import { Hono } from "hono"
import type { WorkerBindings } from "./bindings"
import type { createFeedModule } from "./modules/feed/module"

type AppModules = { feed: ReturnType<typeof createFeedModule> }

export const createApp = ({ feed }: AppModules) =>
  new Hono<{ Bindings: WorkerBindings }>()
    .basePath("/api")
    .get("/health", (c) => c.json({ status: "ok" }))
    .route("/feed", feed)
    .notFound((c) => c.json({ error: "Not found" }, 404))
