export const recentWorksSchedule = "3-58/5 * * * *"

export const paperSchedules = {
  "*/30 * * * *": { source: "arxiv", checkpointSource: "arxiv", reconcile: false },
  "15,45 * * * *": { source: "arxiv", checkpointSource: "arxiv-reconciliation", reconcile: true },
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
