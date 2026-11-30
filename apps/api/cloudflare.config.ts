import { bindings, defineConfig } from "cf/config"

export default defineConfig({
  worker: {
    name: "papernova-api",
    compatibilityDate: "2026-11-29",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint: "src/index.ts",
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api", "/api/*"],
    },
    env: {
      BETTER_AUTH_URL: bindings.text(process.env.BETTER_AUTH_URL || "http://localhost:5173"),
      BETTER_AUTH_SECRET: bindings.secret(),
      GOOGLE_CLIENT_ID: bindings.secret(),
      GOOGLE_CLIENT_SECRET: bindings.secret(),
      DB: bindings.d1({
        name: "papernova",
        id: process.env.PAPERNOVA_D1_ID ?? "00000000-0000-4000-8000-000000000000",
      }),
    },
  },
})
