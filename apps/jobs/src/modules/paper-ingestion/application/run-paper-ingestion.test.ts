import { describe, expect, it, vi } from "vitest"
import { runPaperIngestion, type IngestionCheckpoint, type PaperEntry } from "./run-paper-ingestion"

const scheduledTime = Date.parse("2026-11-30T12:00:00Z")
const minute = 60_000
const day = 24 * 60 * minute
const cutoff = scheduledTime - 30 * minute

const entry: PaperEntry = {
  identifier: "example-1",
  version: 1,
  title: "A paper",
  authors: ["A. Author"],
  publishedAt: cutoff - minute,
  updatedAt: cutoff - minute,
  publicationType: "journal",
  sourceUrl: "https://journal.example.org/record/example-1",
  versionUrl: "https://journal.example.org/record/example-1?version=1",
}

const setup = () => {
  let checkpoint: IngestionCheckpoint = {
    windowStart: null,
    windowEnd: null,
    nextOffset: 0,
    revision: 0,
    lastSuccessAt: null,
  }
  return {
    readCheckpoint: async () => checkpoint,
    fetchPage: vi.fn(async () => ({ entries: [entry], hasMore: false })),
    saveEntries: vi.fn(async () => {}),
    advanceCheckpoint: vi.fn(async (next: IngestionCheckpoint) => {
      checkpoint = { ...next, revision: next.revision + 1 }
      return true
    }),
    waitBetweenRequests: vi.fn(async () => {}),
    now: () => scheduledTime,
  }
}

describe("paper ingestion", () => {
  it.each([
    { reconcile: false, failingStep: "fetchPage", lookbackDays: 1 },
    { reconcile: false, failingStep: "saveEntries", lookbackDays: 1 },
    { reconcile: true, failingStep: "fetchPage", lookbackDays: 7 },
    { reconcile: true, failingStep: "saveEntries", lookbackDays: 7 },
  ] as const)(
    "keeps the original window when $failingStep fails on the first page (reconcile: $reconcile)",
    async ({ reconcile, failingStep, lookbackDays }) => {
      const dependencies = setup()
      dependencies[failingStep].mockRejectedValueOnce(new Error("First page failure"))
      const start = cutoff - lookbackDays * day

      await expect(runPaperIngestion(scheduledTime, dependencies, reconcile)).rejects.toThrow(
        "First page failure",
      )
      expect(await dependencies.readCheckpoint()).toMatchObject({
        windowStart: start,
        windowEnd: cutoff,
        nextOffset: 0,
        lastSuccessAt: null,
      })

      await runPaperIngestion(scheduledTime + 30 * minute, dependencies, reconcile)
      expect(dependencies.fetchPage).toHaveBeenNthCalledWith(2, {
        start,
        end: cutoff,
        offset: 0,
        limit: 50,
      })
    },
  )

  it("retries the failed page within the original window", async () => {
    const dependencies = setup()
    dependencies.fetchPage.mockResolvedValueOnce({ entries: [entry], hasMore: true })
    dependencies.saveEntries
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error("D1 failure"))

    await expect(runPaperIngestion(scheduledTime, dependencies)).rejects.toThrow("D1 failure")
    expect(await dependencies.readCheckpoint()).toMatchObject({
      windowStart: cutoff - day,
      windowEnd: cutoff,
      nextOffset: 1,
      lastSuccessAt: null,
    })

    const nextTick = scheduledTime + 30 * minute
    expect(await runPaperIngestion(nextTick, dependencies)).toMatchObject({
      nextOffset: 0,
      backlogMinutes: 0,
    })
    expect(dependencies.fetchPage).toHaveBeenNthCalledWith(3, {
      start: cutoff - day,
      end: cutoff,
      offset: 1,
      limit: 50,
    })
    expect(dependencies.fetchPage).toHaveBeenNthCalledWith(4, {
      start: cutoff,
      end: cutoff + 30 * minute,
      offset: 0,
      limit: 50,
    })
  })

  it("keeps the checkpoint when it exhausts the page budget", async () => {
    const dependencies = setup()
    dependencies.fetchPage.mockResolvedValue({ entries: [entry], hasMore: true })

    const result = await runPaperIngestion(scheduledTime, dependencies)
    expect(result).toMatchObject({ processed: 3, nextOffset: 3, lastSuccessAt: null })
    expect(dependencies.waitBetweenRequests).toHaveBeenCalledTimes(2)
  })

  it("starts reconciliation at most daily and looks back seven days", async () => {
    const dependencies = setup()

    await runPaperIngestion(scheduledTime, dependencies, true)
    await runPaperIngestion(scheduledTime + 30 * minute, dependencies, true)

    expect(dependencies.fetchPage).toHaveBeenCalledExactlyOnceWith({
      start: cutoff - 7 * day,
      end: cutoff,
      offset: 0,
      limit: 50,
    })
  })
})
