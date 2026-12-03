import {
  cosineSimilarity,
  type EmbeddedInterest,
  interestEmbeddingInput,
  recommendationWindowMs,
} from "@papernova/domain/recommendations"

type CatalogEntry = Omit<EmbeddedInterest, "vector"> & {
  description: string
  embedding: { input: string; vector: number[] } | null
}
type PaperInput = { paperId: string; input: string; vector: number[] | null }
type GeneratedInterest = { interestKey: string; input: string; vector: number[] }
type Assignment = { interestKey: string; score: number }

export type ClassificationStore = {
  readCatalog: () => Promise<CatalogEntry[]>
  saveInterestEmbeddings: (entries: GeneratedInterest[]) => Promise<void>
  readPending: (window: {
    since: number
    until: number
    catalogVersion: string
  }) => Promise<PaperInput[]>
  saveClassification: (
    paper: Omit<PaperInput, "vector"> & {
      vector: number[]
      catalogVersion: string
      classifiedAt: number
    },
    assignments: Assignment[],
  ) => Promise<void>
  prune: (since: number) => Promise<void>
}

type Dependencies = {
  store: ClassificationStore
  embed: (texts: string[]) => Promise<number[][]>
  fingerprint: (data: string) => Promise<string>
}

const catalogBatchSize = 16
const catalogRunLimit = 80
const classificationVersion = "v1"
const classificationThreshold = 0.5

const classify = (vector: number[], interests: EmbeddedInterest[]): Assignment[] => {
  const ranked = interests
    .map(({ key, parentKey, vector: target }) => ({
      interestKey: key,
      parentKey,
      score: cosineSimilarity(vector, target),
    }))
    .filter(({ score }) => score >= classificationThreshold)
    // oxlint-disable-next-line unicorn/no-array-sort -- Only the freshly built result is sorted.
    .sort((left, right) => right.score - left.score)
  const area = ranked.find(({ parentKey }) => parentKey === null)
  if (!area) {
    return []
  }
  const theme = ranked.find(({ parentKey }) => parentKey === area.interestKey)
  return theme ? [area, theme] : [area]
}

export const createClassifyRecentPapers =
  ({ store, embed, fingerprint }: Dependencies) =>
  async (now: number) => {
    const since = now - recommendationWindowMs
    await store.prune(since)
    const catalog = (await store.readCatalog()).map((entry) => ({
      ...entry,
      input: interestEmbeddingInput(entry.label, entry.description),
    }))
    const pending = catalog.filter(({ input, embedding }) => input !== embedding?.input)
    let generatedInterests = 0
    for (
      let offset = 0;
      offset < Math.min(pending.length, catalogRunLimit);
      offset += catalogBatchSize
    ) {
      const batch = pending.slice(offset, offset + catalogBatchSize)
      const vectors = await embed(batch.map(({ input }) => input))
      const generated = batch.map((item, index) => {
        const vector = vectors[index]
        if (!vector) {
          throw new Error("Missing interest embedding")
        }
        item.embedding = { input: item.input, vector }
        return { interestKey: item.key, input: item.input, vector }
      })
      await store.saveInterestEmbeddings(generated)
      generatedInterests += generated.length
    }
    if (pending.length > generatedInterests) {
      return { generatedInterests, classifiedPapers: 0 }
    }

    const embedded = catalog.flatMap(({ key, label, parentKey, embedding }) =>
      embedding ? [{ key, label, parentKey, vector: embedding.vector }] : [],
    )
    if (!embedded.length) {
      return { generatedInterests, classifiedPapers: 0 }
    }
    const catalogVersion = await fingerprint(
      JSON.stringify([
        classificationVersion,
        catalog.map(({ key, parentKey, embedding }) => [key, parentKey, embedding?.input]),
      ]),
    )
    const papers = await store.readPending({ since, until: now, catalogVersion })
    const missing = papers.filter(({ vector }) => vector === null)
    const generated = missing.length ? await embed(missing.map(({ input }) => input)) : []
    const newVectors = new Map(missing.map(({ paperId }, index) => [paperId, generated[index]]))
    for (const paper of papers) {
      const vector = paper.vector ?? newVectors.get(paper.paperId)
      if (!vector) {
        throw new Error("Missing paper embedding")
      }
      await store.saveClassification(
        {
          ...paper,
          vector,
          catalogVersion,
          classifiedAt: now,
        },
        classify(vector, embedded),
      )
    }
    return { generatedInterests, classifiedPapers: papers.length }
  }
