export const preprintSchedules = {
  "*/30 * * * *": { source: "arxiv", checkpointSource: "arxiv", reconcile: false },
  "15,45 * * * *": { source: "arxiv", checkpointSource: "arxiv-reconciliation", reconcile: true },
} as const

export type PreprintSchedule = (typeof preprintSchedules)[keyof typeof preprintSchedules]

export const resolvePreprintSchedule = (cron: string): PreprintSchedule => {
  const expression = cron || "*/30 * * * *"
  const schedule = Object.entries(preprintSchedules).find(([key]) => key === expression)
  if (!schedule) {
    throw new Error(`Unknown preprint ingestion schedule: ${expression}`)
  }
  return schedule[1]
}
