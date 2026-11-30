import type { IngestionAdapter } from "../application/run-paper-ingestion"
import type { WorkEntry, WorksPage } from "./ingestion-types"

type Dependencies = {
  readCursor: (day: string) => Promise<string | null | undefined>
  fetchPage: (from: string, through: string, cursor: string) => Promise<WorksPage>
  saveEntries: (entries: WorkEntry[]) => Promise<void>
  saveCursor: (
    day: string,
    previous: string | null | undefined,
    cursor: string | null,
  ) => Promise<void>
}

const day = 86_400_000
const date = (time: number) => new Date(time).toISOString().slice(0, 10)

export const createRecentWorksIngestionAdapter = async (
  scheduledTime: number,
  dependencies: Dependencies,
  repeatCompleted = false,
): Promise<IngestionAdapter<WorkEntry, { complete: boolean }>> => {
  const scanDay = date(scheduledTime)
  const cursor = await dependencies.readCursor(scanDay)
  let complete = cursor === null

  return {
    maxPages: 1,
    saveEntries: dependencies.saveEntries,
    nextPage: async () => {
      if (complete && !repeatCompleted) {
        return null
      }
      const { entries, nextCursor } = await dependencies.fetchPage(
        date(scheduledTime - 2 * day),
        scanDay,
        cursor ?? "*",
      )
      return {
        entries,
        commit: async () => {
          await dependencies.saveCursor(scanDay, cursor, nextCursor)
          complete = nextCursor === null
          return true
        },
      }
    },
    progress: () => ({ complete }),
  }
}
