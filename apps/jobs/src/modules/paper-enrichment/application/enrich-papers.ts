export type PaperLookup = { scheme: "doi" | "arxiv"; value: string }
export type Candidate = { paperId: string; lookups: PaperLookup[] }
export type PaperEnrichment = {
  workId: string
  topics: { id: string; name: string; score: number }[]
}

type Dependencies = {
  listCandidates: (now: number, limit: number) => Promise<Candidate[]>
  lookupWork: (lookup: PaperLookup) => Promise<PaperEnrichment | null>
  saveEnrichment: (
    paperId: string,
    enrichment: PaperEnrichment | null,
    nextCheckAt: number,
  ) => Promise<void>
}

const day = 24 * 60 * 60 * 1000
const batchSize = 8

export const enrichPapers = async (scheduledTime: number, dependencies: Dependencies) => {
  const candidates = await dependencies.listCandidates(scheduledTime, batchSize)
  let matched = 0

  for (const { paperId, lookups } of candidates) {
    let enrichment: PaperEnrichment | null = null
    for (const lookup of lookups) {
      enrichment = await dependencies.lookupWork(lookup)
      if (enrichment) {
        break
      }
    }
    const retryDays = enrichment?.topics.length ? 7 : 1
    await dependencies.saveEnrichment(paperId, enrichment, scheduledTime + retryDays * day)
    matched += Number(enrichment !== null)
  }

  return { checked: candidates.length, matched }
}
