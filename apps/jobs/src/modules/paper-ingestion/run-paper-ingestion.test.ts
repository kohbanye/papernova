import { describe, expect, it, vi } from "vitest"
import { runPaperIngestion } from "./application/run-paper-ingestion"
import { createArxivIngestionAdapter } from "./infrastructure/arxiv-ingestion-adapter"
import type { IngestionCheckpoint, PaperEntry } from "./infrastructure/ingestion-types"
import { createRecentWorksIngestionAdapter } from "./infrastructure/recent-works-ingestion-adapter"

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

const runArxiv = async (time: number, dependencies: ReturnType<typeof setup>) =>
  runPaperIngestion(await createArxivIngestionAdapter(time, dependencies))

const runRecentWorks = async (
  time: number,
  dependencies: Parameters<typeof createRecentWorksIngestionAdapter>[1],
  repeatCompleted = false,
) => runPaperIngestion(await createRecentWorksIngestionAdapter(time, dependencies, repeatCompleted))

describe("paper ingestion", () => {
  it.each(["fetchPage", "saveEntries"] as const)(
    "keeps the original window when %s fails on the first page",
    async (failingStep) => {
      const dependencies = setup()
      dependencies[failingStep].mockRejectedValueOnce(new Error("First page failure"))
      const start = cutoff - day

      await expect(runArxiv(scheduledTime, dependencies)).rejects.toThrow("First page failure")
      expect(await dependencies.readCheckpoint()).toMatchObject({
        windowStart: start,
        windowEnd: cutoff,
        nextOffset: 0,
        lastSuccessAt: null,
      })

      await runArxiv(scheduledTime + 30 * minute, dependencies)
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

    await expect(runArxiv(scheduledTime, dependencies)).rejects.toThrow("D1 failure")
    expect(await dependencies.readCheckpoint()).toMatchObject({
      windowStart: cutoff - day,
      windowEnd: cutoff,
      nextOffset: 1,
      lastSuccessAt: null,
    })

    const nextTick = scheduledTime + 30 * minute
    expect(await runArxiv(nextTick, dependencies)).toMatchObject({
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

    const result = await runArxiv(scheduledTime, dependencies)
    expect(result).toMatchObject({ processed: 3, nextOffset: 3, lastSuccessAt: null })
    expect(dependencies.waitBetweenRequests).toHaveBeenCalledTimes(2)
  })
})

describe("recent works ingestion", () => {
  const time = Date.parse("2026-11-30T04:03:00Z")

  it("resumes with the saved cursor and advances only after saving", async () => {
    const dependencies = {
      readCursor: vi.fn().mockResolvedValue("saved"),
      fetchPage: vi.fn().mockResolvedValue({ entries: [], nextCursor: "next" }),
      saveEntries: vi
        .fn()
        .mockRejectedValueOnce(new Error("D1 failed"))
        .mockResolvedValue(undefined),
      saveCursor: vi.fn(),
    }
    await expect(runRecentWorks(time, dependencies)).rejects.toThrow("D1 failed")
    expect(dependencies.saveCursor).not.toHaveBeenCalled()
    await runRecentWorks(time + 300_000, dependencies)
    expect(dependencies.fetchPage.mock.calls).toEqual([
      ["2026-11-28", "2026-11-30", "saved"],
      ["2026-11-28", "2026-11-30", "saved"],
    ])
    expect(dependencies.saveCursor).toHaveBeenCalledWith("2026-11-30", "saved", "next")
  })

  it("starts a new scan on the next UTC day", async () => {
    const dependencies = {
      readCursor: vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(undefined),
      fetchPage: vi.fn().mockResolvedValue({ entries: [], nextCursor: null }),
      saveEntries: vi.fn(),
      saveCursor: vi.fn(),
    }

    await expect(runRecentWorks(time, dependencies)).resolves.toEqual({
      processed: 0,
      complete: true,
    })
    await runRecentWorks(time + 86_400_000, dependencies)
    expect(dependencies.fetchPage).toHaveBeenCalledExactlyOnceWith("2026-11-29", "2026-12-01", "*")
  })

  it("revisits a completed scan when the source can publish more records that day", async () => {
    const dependencies = {
      readCursor: vi.fn().mockResolvedValue(null),
      fetchPage: vi.fn().mockResolvedValue({ entries: [], nextCursor: "30" }),
      saveEntries: vi.fn(),
      saveCursor: vi.fn(),
    }
    await runRecentWorks(time, dependencies, true)
    expect(dependencies.fetchPage).toHaveBeenCalledExactlyOnceWith("2026-11-28", "2026-11-30", "*")
    expect(dependencies.saveCursor).toHaveBeenCalledWith("2026-11-30", null, "30")
  })
})
