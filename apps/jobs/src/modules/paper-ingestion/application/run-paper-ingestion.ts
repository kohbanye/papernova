export type IngestionAdapter<Entry, Progress extends object> = {
  maxPages: number
  nextPage: () => Promise<{
    entries: Entry[]
    commit: () => Promise<boolean>
  } | null>
  saveEntries: (entries: Entry[]) => Promise<void>
  progress: () => Progress
}

export const runPaperIngestion = async <Entry, Progress extends object>(
  adapter: IngestionAdapter<Entry, Progress>,
) => {
  let processed = 0
  for (let pageIndex = 0; pageIndex < adapter.maxPages; pageIndex += 1) {
    const page = await adapter.nextPage()
    if (!page) {
      break
    }
    await adapter.saveEntries(page.entries)
    if (!(await page.commit())) {
      break
    }
    processed += page.entries.length
  }
  return { ...adapter.progress(), processed }
}
