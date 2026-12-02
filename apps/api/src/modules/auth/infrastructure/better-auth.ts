import { accounts, authRateLimits, sessions, users, verifications } from "@papernova/db"
import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { drizzle } from "drizzle-orm/d1"

type AuthOptions = {
  database: D1Database
  baseURL: string
  secret: string
  google: { clientId: string; clientSecret: string }
}

export const createBetterAuth = ({ database, baseURL, secret, google }: AuthOptions) =>
  betterAuth({
    appName: "PaperNova",
    baseURL,
    basePath: "/api/auth",
    secret,
    database: drizzleAdapter(drizzle(database), {
      provider: "sqlite",
      schema: {
        user: users,
        session: sessions,
        account: accounts,
        verification: verifications,
        rateLimit: authRateLimits,
      },
    }),
    emailAndPassword: { enabled: false },
    disabledPaths: [
      "/sign-up/email",
      "/sign-in/email",
      "/change-password",
      "/request-password-reset",
      "/reset-password",
      "/verify-password",
    ],
    account: { accountLinking: { enabled: false }, encryptOAuthTokens: true },
    socialProviders: { google },
    advanced: { ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] } },
    rateLimit: { enabled: true, storage: "database" },
  })
