import { Hono } from "hono"
import { latest } from "./latest"

const app = new Hono<{ Bindings: { DB: D1Database } }>()

app.get("/api/health", (c) => c.json({ status: "ok" }))
app.route("/api/feed/latest", latest)
app.notFound((c) => c.json({ error: "Not found" }, 404))

export default app
