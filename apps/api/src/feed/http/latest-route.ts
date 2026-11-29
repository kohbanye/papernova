import { Hono } from "hono"
import {
  getLatestFeed,
  type LatestPaperReader,
  type PaperPosition,
} from "../application/get-latest-feed"

const decodeCursor = (value: string): PaperPosition | null => {
  if (!value || value.length > 256) {
    return null
  }
  try {
    const decoded: unknown = JSON.parse(atob(value))
    if (!Array.isArray(decoded) || decoded.length !== 2) {
      return null
    }
    const [publishedAt, id]: unknown[] = decoded
    if (
      typeof publishedAt !== "number" ||
      !Number.isSafeInteger(publishedAt) ||
      typeof id !== "string" ||
      !id ||
      id.length > 100
    ) {
      return null
    }
    return { publishedAt, id }
  } catch {
    return null
  }
}

export const createLatestRoute = (createReader: (database: D1Database) => LatestPaperReader) => {
  const route = new Hono<{ Bindings: { DB: D1Database } }>()
  route.get("/", async (c) => {
    const size = c.req.query("limit") ?? "10"
    const limit = Number(size)
    if (!/^\d{1,2}$/.test(size) || limit < 1 || limit > 50) {
      return c.json({ error: "limit must be an integer between 1 and 50" }, 400)
    }

    const rawCursor = c.req.query("cursor")
    const cursor = rawCursor === undefined ? undefined : decodeCursor(rawCursor)
    if (cursor === null) {
      return c.json({ error: "Invalid cursor" }, 400)
    }

    const { items, nextPosition } = await getLatestFeed(createReader(c.env.DB), {
      limit,
      after: cursor,
    })
    return c.json({
      items: items.map((paper) => ({
        ...paper,
        publishedAt: new Date(paper.publishedAt).toISOString(),
      })),
      nextCursor: nextPosition
        ? btoa(JSON.stringify([nextPosition.publishedAt, nextPosition.id]))
        : null,
    })
  })
  return route
}
