import { createFactory } from "hono/factory"
import { z } from "zod"
import type { GetLatestFeed } from "../application/get-latest-feed"
import { feedPageSizeSchema, feedPageSize } from "@papernova/domain/feed"
import { cursorSchema, encodeCursor } from "./cursor"

export type FeedDependencies = { getLatestFeed: GetLatestFeed }

const limitSchema = z
  .string()
  .regex(/^\d+$/)
  .max(String(feedPageSize.max).length)
  .transform(Number)
  .pipe(feedPageSizeSchema)
  .prefault(String(feedPageSize.default))

export const createFeedRoutes = () =>
  createFactory<{ Variables: { feed: FeedDependencies } }>()
    .createApp()
    .get("/latest", async (c) => {
      const limit = limitSchema.safeParse(c.req.query("limit"))
      if (!limit.success) {
        return c.json(
          { error: `limit must be an integer between ${feedPageSize.min} and ${feedPageSize.max}` },
          400,
        )
      }

      const cursor = cursorSchema.safeParse(c.req.query("cursor"))
      if (!cursor.success) {
        return c.json({ error: "Invalid cursor" }, 400)
      }

      const { items, nextPosition } = await c.var.feed.getLatestFeed({
        limit: limit.data,
        after: cursor.data,
      })
      return c.json({
        items: items.map((paper) => ({
          ...paper,
          publishedAt: new Date(paper.publishedAt).toISOString(),
        })),
        nextCursor: nextPosition ? encodeCursor(nextPosition) : null,
      })
    })
