import { Hono } from "hono"
import { createLatestRoute } from "./feed/http/latest-route"
import { createD1LatestPaperReader } from "./feed/infrastructure/d1-latest-paper-reader"

const app = new Hono<{ Bindings: { DB: D1Database } }>()

app.get("/api/health", (c) => c.json({ status: "ok" }))
app.route("/api/feed/latest", createLatestRoute(createD1LatestPaperReader))
app.notFound((c) => c.json({ error: "Not found" }, 404))

export default app
