import { expect, it, vi } from "vitest"
import { enrichPapers } from "./enrich-papers"

const time = Date.parse("2026-11-30T00:00:00Z")
const day = 86_400_000
const doi = { scheme: "doi", value: "10.1000/example" } as const
const arxiv = { scheme: "arxiv", value: "2611.00001" } as const
const candidate = { paperId: "arxiv:2611.00001", lookups: [doi, arxiv] }
const match = {
  workId: "https://openalex.org/W1",
  topics: [{ id: "https://openalex.org/T1", name: "Robotics", score: 0.9 }],
}

it("falls back to the exact arXiv ID after a DOI miss and stores topics", async () => {
  const dependencies = {
    listCandidates: vi.fn().mockResolvedValue([candidate]),
    lookupWork: vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(match),
    saveEnrichment: vi.fn().mockResolvedValue(undefined),
  }

  await expect(enrichPapers(time, dependencies)).resolves.toEqual({ checked: 1, matched: 1 })
  expect(dependencies.lookupWork.mock.calls).toEqual([[doi], [arxiv]])
  expect(dependencies.saveEnrichment).toHaveBeenCalledWith(candidate.paperId, match, time + 7 * day)
})

it("schedules a retry for a work that OpenAlex has not indexed yet", async () => {
  const dependencies = {
    listCandidates: vi.fn().mockResolvedValue([candidate]),
    lookupWork: vi.fn().mockResolvedValue(null),
    saveEnrichment: vi.fn().mockResolvedValue(undefined),
  }

  await expect(enrichPapers(time, dependencies)).resolves.toEqual({ checked: 1, matched: 0 })
  expect(dependencies.saveEnrichment).toHaveBeenCalledWith(candidate.paperId, null, time + day)
})

it("leaves the paper eligible when OpenAlex returns an API error", async () => {
  const dependencies = {
    listCandidates: vi.fn().mockResolvedValue([candidate]),
    lookupWork: vi.fn().mockRejectedValue(new Error("OpenAlex returned HTTP 429")),
    saveEnrichment: vi.fn(),
  }

  await expect(enrichPapers(time, dependencies)).rejects.toThrow("HTTP 429")
  expect(dependencies.saveEnrichment).not.toHaveBeenCalled()
})
