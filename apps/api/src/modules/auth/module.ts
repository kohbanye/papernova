import type { WorkerBindings } from "../../bindings"
import { createAuthRoutes, type AuthDependencies } from "./http/auth-routes"
import { createBetterAuth } from "./infrastructure/better-auth"

const resolveAuth = (env: WorkerBindings): AuthDependencies | null => {
  const secret = env.BETTER_AUTH_SECRET
  if (!secret || secret.length < 32) {
    return null
  }

  const google =
    env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
      ? { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET }
      : undefined
  const auth = createBetterAuth({ database: env.DB, baseURL: env.BETTER_AUTH_URL, secret, google })
  return { handle: auth.handler, googleEnabled: google !== undefined }
}

export const createAuthModule = (resolve = resolveAuth) => createAuthRoutes(resolve)
