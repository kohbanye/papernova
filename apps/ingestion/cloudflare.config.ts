import { bindings, defineConfig, triggers } from "cf/config"

export default defineConfig({
  worker: {
    name: "papernova-ingestion",
    compatibilityDate: "2026-11-29",
    entrypoint: "src/index.ts",
    workersDev: false,
    previewUrls: false,
    observability: {
      enabled: true,
    },
    triggers: [
      triggers.scheduled({
        schedule: "*/30 * * * *",
      }),
      triggers.scheduled({
        schedule: "15,45 * * * *",
      }),
    ],
    env: {
      DB: bindings.d1({
        name: "papernova",
        id: "00000000-0000-4000-8000-000000000000",
      }),
    },
  },
})
