import { interestsSchema } from "@papernova/contract"
import { Hono } from "hono"
import { createMiddleware } from "hono/factory"
import type { WorkerBindings } from "../../../bindings"
import type { InterestUseCases } from "../application/interests"

type InterestBindings = { Bindings: WorkerBindings; Variables: { userId: string } }

export type ResolveUserId = (env: WorkerBindings, headers: Headers) => Promise<string | null>

export const createInterestRoutes = (
  resolve: (env: WorkerBindings) => InterestUseCases,
  resolveUserId: ResolveUserId,
) => {
  const requireUser = createMiddleware<InterestBindings>(async (c, next) => {
    c.header("Cache-Control", "no-store")
    const userId = await resolveUserId(c.env, c.req.raw.headers)
    if (!userId) {
      return c.json({ error: "Sign-in required" }, 401)
    }
    c.set("userId", userId)
    await next()
  })

  return new Hono<InterestBindings>()
    .get("/topics", requireUser, async (c) => c.json({ topics: await resolve(c.env).listTopics() }))
    .get("/me/interests", requireUser, async (c) =>
      c.json({ topicIds: await resolve(c.env).getTopicIds(c.var.userId) }),
    )
    .patch("/me/interests", requireUser, async (c) => {
      if (
        c.req.header("Content-Type")?.split(";")[0]?.trim().toLowerCase() !== "application/json"
      ) {
        return c.json({ error: "Expected application/json" }, 415)
      }
      const body = interestsSchema.safeParse(await c.req.json().catch(() => null))
      if (!body.success) {
        return c.json({ error: "Invalid topic selection" }, 400)
      }
      const result = await resolve(c.env).saveTopics(c.var.userId, body.data.topicIds)
      if (result.error) {
        return c.json({ error: result.error }, 400)
      }
      return c.json({ topicIds: result.topicIds })
    })
}
