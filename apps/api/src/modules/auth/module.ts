import type { WorkerBindings } from "../../bindings"
import { createAuthRoutes, type AuthDependencies } from "./http/auth-routes"
import { createBetterAuth } from "./infrastructure/better-auth"

const resolveAuth = (env: WorkerBindings): AuthDependencies | null => {
  const { DB: database, BETTER_AUTH_URL: baseURL, BETTER_AUTH_SECRET: secret } = env
  const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = env
  if (!secret || secret.length < 32 || !clientId || !clientSecret) {
    return null
  }

  const auth = createBetterAuth({ database, baseURL, secret, google: { clientId, clientSecret } })
  return { handle: auth.handler }
}

export const createAuthModule = (resolve = resolveAuth) => createAuthRoutes(resolve)
