import type { runPreprintIngestion } from "../application/run-preprint-ingestion"
import { resolvePreprintSchedule, type PreprintSchedule } from "../schedules"

type RunIngestion = (
  scheduledTime: number,
  schedule: PreprintSchedule,
) => ReturnType<typeof runPreprintIngestion>

export const runScheduledPreprintIngestion = async (
  { cron, scheduledTime }: { cron: string; scheduledTime: number },
  runIngestion: RunIngestion,
) => {
  const schedule = resolvePreprintSchedule(cron)
  const { source, checkpointSource } = schedule
  try {
    const result = await runIngestion(scheduledTime, schedule)
    console.log(`${source}_ingestion_finished`, { source: checkpointSource, ...result })
  } catch (error) {
    console.error(`${source}_ingestion_failed`, { source: checkpointSource, scheduledTime, error })
    throw error
  }
}
