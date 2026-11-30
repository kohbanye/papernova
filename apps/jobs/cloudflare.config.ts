import { bindings, defineConfig, triggers } from "cf/config"
import { paperEnrichmentSchedule } from "./src/modules/paper-enrichment/schedule.ts"
import { paperSchedules, recentWorksSchedules } from "./src/modules/paper-ingestion/schedules.ts"

export default defineConfig({
  worker: {
    name: "papernova-jobs",
    compatibilityDate: "2026-11-29",
    entrypoint: "src/index.ts",
    workersDev: false,
    previewUrls: false,
    observability: {
      enabled: true,
    },
    triggers: [
      ...Object.keys(paperSchedules),
      paperEnrichmentSchedule,
      ...Object.keys(recentWorksSchedules),
    ].map((schedule) => triggers.scheduled({ schedule })),
    env: {
      OPENALEX_API_KEY: bindings.secret(),
      DB: bindings.d1({
        name: "papernova",
        id: process.env.PAPERNOVA_D1_ID ?? "00000000-0000-4000-8000-000000000000",
      }),
    },
  },
})
