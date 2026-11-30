import { Hono } from "hono"
import type { WorkerBindings } from "./bindings"
import { createFeedRoutes, type ResolveLatestFeed } from "./modules/feed/http/feed-routes"

export const createApp = (resolveLatestFeed: ResolveLatestFeed) =>
  new Hono<{ Bindings: WorkerBindings }>()
    .basePath("/api")
    .get("/health", (c) => c.json({ status: "ok" }))
    .route("/feed", createFeedRoutes(resolveLatestFeed))
    .notFound((c) => c.json({ error: "Not found" }, 404))
