export const paperSchedules = {
  "*/30 * * * *": "arxiv",
  "3,33 * * * *": "openalex",
  "10,40 * * * *": "biorxiv",
  "20,50 * * * *": "medrxiv",
} as const

export type PaperSource = (typeof paperSchedules)[keyof typeof paperSchedules]

export const resolvePaperSource = (cron: string): PaperSource => {
  const expression = cron || "*/30 * * * *"
  const schedule = Object.entries(paperSchedules).find(([key]) => key === expression)
  if (!schedule) {
    throw new Error(`Unknown paper ingestion schedule: ${expression}`)
  }
  return schedule[1]
}
