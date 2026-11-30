import { createFactory } from "hono/factory"
import type { WorkerBindings } from "../../../bindings"
import type { GetLatestFeed, PaperPosition } from "../application/get-latest-feed"

export type ResolveLatestFeed = (bindings: WorkerBindings) => GetLatestFeed

const factory = createFactory<{
  Bindings: WorkerBindings
  Variables: { getLatestFeed: GetLatestFeed }
}>()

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

export const createFeedRoutes = (resolveLatestFeed: ResolveLatestFeed) => {
  const injectLatestFeed = factory.createMiddleware(async (c, next) => {
    c.set("getLatestFeed", resolveLatestFeed(c.env))
    await next()
  })

  return factory.createApp().get("/latest", injectLatestFeed, async (c) => {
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

    const { items, nextPosition } = await c.var.getLatestFeed({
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
}
