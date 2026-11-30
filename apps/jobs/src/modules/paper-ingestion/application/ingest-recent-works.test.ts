import { expect, it, vi } from "vitest"
import { ingestRecentWorks } from "./run-paper-ingestion"

const time = Date.parse("2026-11-30T04:03:00Z")

it("resumes with the saved cursor and advances only after saving", async () => {
  const dependencies = {
    readCursor: vi.fn().mockResolvedValue("saved"),
    fetchPage: vi.fn().mockResolvedValue({ entries: [], nextCursor: "next" }),
    saveEntries: vi.fn().mockRejectedValueOnce(new Error("D1 failed")).mockResolvedValue(undefined),
    saveCursor: vi.fn(),
  }
  await expect(ingestRecentWorks(time, dependencies)).rejects.toThrow("D1 failed")
  expect(dependencies.saveCursor).not.toHaveBeenCalled()
  await ingestRecentWorks(time + 300_000, dependencies)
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

  await expect(ingestRecentWorks(time, dependencies)).resolves.toEqual({
    processed: 0,
    complete: true,
  })
  await ingestRecentWorks(time + 86_400_000, dependencies)
  expect(dependencies.fetchPage).toHaveBeenCalledExactlyOnceWith("2026-11-29", "2026-12-01", "*")
})

it("revisits a completed scan when the source can publish more records that day", async () => {
  const dependencies = {
    readCursor: vi.fn().mockResolvedValue(null),
    fetchPage: vi.fn().mockResolvedValue({ entries: [], nextCursor: "30" }),
    saveEntries: vi.fn(),
    saveCursor: vi.fn(),
  }
  await ingestRecentWorks(time, dependencies, true)
  expect(dependencies.fetchPage).toHaveBeenCalledExactlyOnceWith("2026-11-28", "2026-11-30", "*")
  expect(dependencies.saveCursor).toHaveBeenCalledWith("2026-11-30", null, "30")
})
