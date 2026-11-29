import { Hono } from "hono"

const app = new Hono<{ Bindings: { DB: D1Database } }>()

app.get("/api/health", (c) => c.json({ status: "ok" }))
app.notFound((c) => c.json({ error: "Not found" }, 404))

export default app
