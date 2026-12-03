import { Hono } from "hono"
import type { WorkerBindings } from "./bindings"
import type { createAuthModule } from "./modules/auth/module"
import type { createFeedModule } from "./modules/feed/module"

type AppModules = {
  feed: ReturnType<typeof createFeedModule>
  auth: ReturnType<typeof createAuthModule>
}

export const createApp = ({ feed, auth }: AppModules) =>
  new Hono<{ Bindings: WorkerBindings }>()
    .basePath("/api")
    .get("/health", (c) => c.json({ status: "ok" }))
    .route("/feed", feed)
    .route("/auth", auth)
    .notFound((c) => c.json({ error: "Not found" }, 404))
