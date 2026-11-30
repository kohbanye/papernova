export const recentWorksSchedule = "3,33 * * * *"

export const paperSchedules = {
  "*/30 * * * *": { source: "arxiv", checkpointSource: "arxiv" },
} as const

export type PaperSchedule = (typeof paperSchedules)[keyof typeof paperSchedules]

export const resolvePaperSchedule = (cron: string): PaperSchedule => {
  const expression = cron || "*/30 * * * *"
  const schedule = Object.entries(paperSchedules).find(([key]) => key === expression)
  if (!schedule) {
    throw new Error(`Unknown paper ingestion schedule: ${expression}`)
  }
  return schedule[1]
}
