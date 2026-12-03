import { createFactory } from "hono/factory"
import { z } from "zod"
import type { GetLatestFeed } from "../application/get-latest-feed"
import { feedPageSizeSchema, feedPageSize } from "@papernova/domain/feed"
import type { ResolveUserId } from "../../auth/module"
import type { GetForYouFeed } from "../application/get-for-you-feed"
import type { WorkerBindings } from "../../../bindings"
import { encodeForYouCursor, forYouCursorSchema } from "./for-you-cursor"
import { cursorSchema, encodeCursor } from "./cursor"

export type FeedDependencies = { getLatestFeed: GetLatestFeed; getForYouFeed: GetForYouFeed }

const limitSchema = z
  .string()
  .regex(/^\d+$/)
  .max(String(feedPageSize.max).length)
  .transform(Number)
  .pipe(feedPageSizeSchema)
  .prefault(String(feedPageSize.default))

export const createFeedRoutes = (resolveUserId: ResolveUserId) =>
  createFactory<{ Bindings: WorkerBindings; Variables: { feed: FeedDependencies } }>()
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
    .get("/for-you", async (c) => {
      c.header("Cache-Control", "no-store")
      const userId = await resolveUserId(c.env, c.req.raw.headers)
      if (!userId) {
        return c.json({ error: "Sign-in required" }, 401)
      }

      const limit = limitSchema.safeParse(c.req.query("limit"))
      const cursor = forYouCursorSchema.safeParse(c.req.query("cursor"))
      if (!limit.success || !cursor.success) {
        return c.json({ error: "Invalid feed pagination" }, 400)
      }

      const { items, nextPosition } = await c.var.feed.getForYouFeed({
        userId,
        limit: limit.data,
        after: cursor.data,
      })
      return c.json({
        items: items.map(({ score: _score, ...paper }) => ({
          ...paper,
          publishedAt: new Date(paper.publishedAt).toISOString(),
        })),
        nextCursor: nextPosition ? encodeForYouCursor(nextPosition) : null,
      })
    })
