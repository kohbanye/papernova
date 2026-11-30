import type { ArxivCheckpointSource, runArxivIngestion } from "../application/run-arxiv-ingestion"

type RunIngestion = (
  scheduledTime: number,
  checkpointSource: ArxivCheckpointSource,
) => ReturnType<typeof runArxivIngestion>

export const runScheduledArxivIngestion = async (
  { cron, scheduledTime }: { cron: string; scheduledTime: number },
  runIngestion: RunIngestion,
) => {
  const source = cron === "15,45 * * * *" ? "arxiv-reconciliation" : "arxiv"
  try {
    const result = await runIngestion(scheduledTime, source)
    console.log("arxiv_ingestion_finished", { source, ...result })
  } catch (error) {
    console.error("arxiv_ingestion_failed", { source, scheduledTime, error })
    throw error
  }
}
