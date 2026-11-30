import { bindings, defineConfig, triggers } from "cf/config"
import { preprintSchedules } from "./src/modules/preprint-ingestion/schedules.ts"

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
    triggers: Object.keys(preprintSchedules).map((schedule) => triggers.scheduled({ schedule })),
    env: {
      DB: bindings.d1({
        name: "papernova",
        id: "00000000-0000-4000-8000-000000000000",
      }),
    },
  },
})
