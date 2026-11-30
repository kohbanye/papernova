import type { Paper } from "@papernova/domain/paper"

export type WorkEntry = Omit<Paper, "id"> & {
  workId: string
  doi: string | null
  arxivId: string | null
  updatedAt: number
}

export type WorksPage = { entries: WorkEntry[]; nextCursor: string | null }

type Dependencies = {
  readCursor: (day: string) => Promise<string | null | undefined>
  fetchPage: (from: string, through: string, cursor: string) => Promise<WorksPage>
  saveEntries: (entries: WorkEntry[]) => Promise<void>
  saveCursor: (day: string, previous: string | undefined, cursor: string | null) => Promise<void>
}

const dayMs = 86_400_000
const date = (time: number) => new Date(time).toISOString().slice(0, 10)

export const ingestRecentWorks = async (scheduledTime: number, dependencies: Dependencies) => {
  const day = date(scheduledTime)
  const cursor = await dependencies.readCursor(day)
  if (cursor === null) {
    return { processed: 0, complete: true }
  }

  // Revisit recent publication dates every day to pick up late indexing.
  const page = await dependencies.fetchPage(date(scheduledTime - 2 * dayMs), day, cursor ?? "*")
  await dependencies.saveEntries(page.entries)
  await dependencies.saveCursor(day, cursor, page.nextCursor)

  return { processed: page.entries.length, complete: page.nextCursor === null }
}
