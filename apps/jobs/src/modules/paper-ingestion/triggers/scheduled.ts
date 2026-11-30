import type { runPaperIngestion } from "../application/run-paper-ingestion"
import { resolvePaperSchedule, type PaperSchedule } from "../schedules"

type RunIngestion = (
  scheduledTime: number,
  schedule: PaperSchedule,
) => ReturnType<typeof runPaperIngestion>

export const runScheduledPaperIngestion = async (
  { cron, scheduledTime }: { cron: string; scheduledTime: number },
  runIngestion: RunIngestion,
) => {
  const schedule = resolvePaperSchedule(cron)
  const { source, checkpointSource } = schedule
  try {
    const result = await runIngestion(scheduledTime, schedule)
    console.log(`${source}_ingestion_finished`, { source: checkpointSource, ...result })
  } catch (error) {
    console.error(`${source}_ingestion_failed`, { source: checkpointSource, scheduledTime, error })
    throw error
  }
}
