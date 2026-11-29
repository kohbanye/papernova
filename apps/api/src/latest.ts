import { papers } from "@papernova/db"
import { and, desc, eq, lt, or } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import { Hono } from "hono"

export const latest = new Hono<{ Bindings: { DB: D1Database } }>()

latest.get("/", async (c) => {
  const size = c.req.query("limit") ?? "10"
  const limit = Number(size)
  if (!/^\d{1,2}$/.test(size) || limit < 1 || limit > 50) {
    return c.json({ error: "limit must be an integer between 1 and 50" }, 400)
  }

  const rawCursor = c.req.query("cursor")
  const cursor = rawCursor === undefined ? undefined : decodeCursor(rawCursor)
  if (cursor === null) return c.json({ error: "Invalid cursor" }, 400)

  const db = drizzle(c.env.DB)
  const rows = await db
    .select({
      id: papers.id,
      title: papers.title,
      authors: papers.authors,
      publishedAt: papers.publishedAt,
      publicationType: papers.publicationType,
      sourceUrl: papers.sourceUrl,
    })
    .from(papers)
    .where(
      cursor &&
        or(
          lt(papers.publishedAt, cursor.publishedAt),
          and(eq(papers.publishedAt, cursor.publishedAt), lt(papers.id, cursor.id)),
        ),
    )
    .orderBy(desc(papers.publishedAt), desc(papers.id))
    .limit(limit + 1)

  const page = rows.slice(0, limit)
  const last = page.at(-1)
  return c.json({
    items: page.map((paper) => ({
      ...paper,
      publishedAt: new Date(paper.publishedAt).toISOString(),
    })),
    nextCursor:
      rows.length > limit && last ? btoa(JSON.stringify([last.publishedAt, last.id])) : null,
  })
})

function decodeCursor(value: string): { publishedAt: number; id: string } | null {
  if (!value || value.length > 256) return null
  try {
    const decoded: unknown = JSON.parse(atob(value))
    if (!Array.isArray(decoded) || decoded.length !== 2) return null
    const [publishedAt, id] = decoded
    if (!Number.isSafeInteger(publishedAt) || typeof id !== "string" || !id || id.length > 100)
      return null
    return { publishedAt, id }
  } catch {
    return null
  }
}
