import { createFactory } from "hono/factory"
import { z } from "zod"
import type { WorkerBindings } from "../../../bindings"
import type { GetLatestFeed } from "../application/get-latest-feed"
import { feedPageSizeSchema, paperPositionSchema } from "../domain/pagination"

export type ResolveLatestFeed = (bindings: WorkerBindings) => GetLatestFeed

const factory = createFactory<{
  Bindings: WorkerBindings
  Variables: { getLatestFeed: GetLatestFeed }
}>()

const limitSchema = z
  .string()
  .regex(/^\d{1,2}$/)
  .transform(Number)
  .pipe(feedPageSizeSchema)
  .prefault("10")

const cursorSchema = z
  .preprocess(
    (input) => {
      if (typeof input !== "string" || input.length === 0 || input.length > 256) {
        return undefined
      }
      try {
        const decoded: unknown = JSON.parse(atob(input))
        return decoded
      } catch {
        return undefined
      }
    },
    z.tuple([z.unknown(), z.unknown()]),
  )
  .transform(([publishedAt, id]) => ({ publishedAt, id }))
  .pipe(paperPositionSchema)
  .optional()

export const createFeedRoutes = (resolveLatestFeed: ResolveLatestFeed) => {
  const injectLatestFeed = factory.createMiddleware(async (c, next) => {
    c.set("getLatestFeed", resolveLatestFeed(c.env))
    await next()
  })

  return factory.createApp().get("/latest", injectLatestFeed, async (c) => {
    const limit = limitSchema.safeParse(c.req.query("limit"))
    if (!limit.success) {
      return c.json({ error: "limit must be an integer between 1 and 50" }, 400)
    }

    const cursor = cursorSchema.safeParse(c.req.query("cursor"))
    if (!cursor.success) {
      return c.json({ error: "Invalid cursor" }, 400)
    }

    const { items, nextPosition } = await c.var.getLatestFeed({
      limit: limit.data,
      after: cursor.data,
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
