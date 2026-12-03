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
    .get("/interests", async (c) => {
      c.header("Cache-Control", "no-store")
      return c.json({ researchAreas: await resolve(c.env).listResearchAreas() })
    })
    .get("/me/interests", requireUser, async (c) =>
      c.json({ interestKeys: await resolve(c.env).getInterestKeys(c.var.userId) }),
    )
    .patch("/me/interests", requireUser, async (c) => {
      if (
        c.req.header("Content-Type")?.split(";")[0]?.trim().toLowerCase() !== "application/json"
      ) {
        return c.json({ error: "Expected application/json" }, 415)
      }
      const body = interestsSchema.safeParse(await c.req.json().catch(() => null))
      if (!body.success) {
        return c.json({ error: "Invalid interest selection" }, 400)
      }
      const result = await resolve(c.env).saveInterests(c.var.userId, body.data.interestKeys)
      if (result.error) {
        return c.json({ error: result.error }, 400)
      }
      return c.json({ interestKeys: result.interestKeys })
    })
}
