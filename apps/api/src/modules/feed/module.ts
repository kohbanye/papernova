import type { ResolveUserId } from "../auth/module"
import { createGetForYouFeed } from "./application/get-for-you-feed"
import { createD1ForYouReader } from "./infrastructure/d1-for-you-reader"
import { Hono } from "hono"
import type { WorkerBindings } from "../../bindings"
import { createGetLatestFeed } from "./application/get-latest-feed"
import { createFeedRoutes, type FeedDependencies } from "./http/feed-routes"
import { createD1LatestPaperReader } from "./infrastructure/d1-latest-paper-reader"

const resolveFeedDependencies = ({ DB }: WorkerBindings): FeedDependencies => ({
  getForYouFeed: createGetForYouFeed(createD1ForYouReader(DB)),
  getLatestFeed: createGetLatestFeed(createD1LatestPaperReader(DB)),
})

export const createFeedModule = (resolveUserId: ResolveUserId, resolve = resolveFeedDependencies) =>
  new Hono<{ Bindings: WorkerBindings; Variables: { feed: FeedDependencies } }>()
    .use("*", async (c, next) => {
      c.set("feed", resolve(c.env))
      await next()
    })
    .route("/", createFeedRoutes(resolveUserId))
