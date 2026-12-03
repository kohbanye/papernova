import { Hono } from "hono"
import type { WorkerBindings } from "./bindings"
import type { createAuthModule } from "./modules/auth/module"
import type { createFeedModule } from "./modules/feed/module"
import type { createInterestModule } from "./modules/interests/module"

type AppModules = {
  feed: ReturnType<typeof createFeedModule>
  auth: ReturnType<typeof createAuthModule>
  interests: ReturnType<typeof createInterestModule>
}

export const createApp = ({ feed, auth, interests }: AppModules) =>
  new Hono<{ Bindings: WorkerBindings }>()
    .basePath("/api")
    .get("/health", (c) => c.json({ status: "ok" }))
    .route("/feed", feed)
    .route("/auth", auth)
    .route("/", interests)
    .notFound((c) => c.json({ error: "Not found" }, 404))
