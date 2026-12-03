import type { WorkerBindings } from "../../bindings"
import { createAuthRoutes, type AuthDependencies } from "./http/auth-routes"
import { createBetterAuth } from "./infrastructure/better-auth"

const resolveBetterAuth = (env: WorkerBindings) => {
  const { DB: database, BETTER_AUTH_URL: baseURL, BETTER_AUTH_SECRET: secret } = env
  const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = env
  if (!secret || secret.length < 32 || !clientId || !clientSecret) {
    return null
  }

  return createBetterAuth({ database, baseURL, secret, google: { clientId, clientSecret } })
}

const resolveAuth = (env: WorkerBindings): AuthDependencies | null => {
  const auth = resolveBetterAuth(env)
  return auth ? { handle: auth.handler } : null
}

export type ResolveUserId = (env: WorkerBindings, headers: Headers) => Promise<string | null>

export const resolveSessionUserId: ResolveUserId = async (env, headers) => {
  const auth = resolveBetterAuth(env)
  const session = await auth?.api.getSession({ headers })
  return session?.user.id ?? null
}

export const createAuthModule = (resolve = resolveAuth) => createAuthRoutes(resolve)
