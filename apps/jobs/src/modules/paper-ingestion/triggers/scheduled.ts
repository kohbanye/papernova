import type { PaperSource } from "../schedules"

type RunIngestion = (scheduledTime: number, source: PaperSource) => Promise<{ processed: number }>

export const runScheduledPaperIngestion = async (
  scheduledTime: number,
  source: PaperSource,
  runIngestion: RunIngestion,
) => {
  try {
    const result = await runIngestion(scheduledTime, source)
    console.log(`${source}_ingestion_finished`, { source, ...result })
  } catch (error) {
    console.error(`${source}_ingestion_failed`, { source, scheduledTime, error })
    throw error
  }
}
