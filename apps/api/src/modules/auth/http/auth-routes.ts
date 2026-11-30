import { Hono } from "hono"
import type { WorkerBindings } from "../../../bindings"

export type AuthDependencies = {
  handle: (request: Request) => Promise<Response>
  googleEnabled: boolean
}

export const createAuthRoutes = (resolve: (env: WorkerBindings) => AuthDependencies | null) =>
  new Hono<{ Bindings: WorkerBindings }>()
    .get("/options", (c) => {
      const auth = resolve(c.env)
      return c.json({ enabled: auth !== null, google: auth?.googleEnabled ?? false })
    })
    .on(["GET", "POST"], "/*", (c) => {
      const auth = resolve(c.env)
      if (!auth) {
        return c.json({ error: "Authentication is unavailable" }, 503)
      }
      return auth.handle(c.req.raw)
    })
