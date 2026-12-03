import type { FeedPageSize, PaperPosition } from "@papernova/domain/feed"
import type { Paper } from "@papernova/domain/paper"
import {
  cosineSimilarity,
  type EmbeddedInterest,
  recommendationWindowMs,
} from "@papernova/domain/recommendations"

export type ForYouPosition = Pick<PaperPosition, "id" | "publishedAt"> & {
  score: number
  asOf: number
}
type InterestMatch = { key: string; selectedKey: string; label: string; similarity: number }

export type RecommendedPaper = Paper & {
  score: number
  reason: { interestKey: string; label: string }
}

export type ForYouReader = {
  readInterests: (
    userId: string,
  ) => Promise<{ catalog: EmbeddedInterest[]; selectedKeys: string[] }>
  readPapers: (query: {
    matches: InterestMatch[]
    limit: number
    since: number
    asOf: number
    after?: ForYouPosition
  }) => Promise<RecommendedPaper[]>
}

const minimumSimilarity = 0.55
const relatedInterestLimit = 5

export const createGetForYouFeed =
  (reader: ForYouReader, now = Date.now) =>
  async ({
    userId,
    limit,
    after,
  }: {
    userId: string
    limit: FeedPageSize
    after?: ForYouPosition
  }) => {
    const { catalog, selectedKeys } = await reader.readInterests(userId)
    const selected = new Set(selectedKeys)
    const matches = new Map<string, InterestMatch>()
    for (const source of catalog.filter(({ key }) => selected.has(key))) {
      const related = catalog
        .map(({ key, vector }) => ({
          key,
          selectedKey: source.key,
          label: source.label,
          similarity: key === source.key ? 1 : cosineSimilarity(source.vector, vector),
        }))
        .filter(({ similarity }) => similarity >= minimumSimilarity)
        // oxlint-disable-next-line unicorn/no-array-sort -- Only the freshly built result is sorted.
        .sort((left, right) => right.similarity - left.similarity)
        .slice(0, relatedInterestLimit)
      for (const match of related) {
        if (match.similarity > (matches.get(match.key)?.similarity ?? 0)) {
          matches.set(match.key, match)
        }
      }
    }
    if (!matches.size) {
      return { items: [], nextPosition: null }
    }

    const asOf = after?.asOf ?? now()
    const rows = await reader.readPapers({
      matches: [...matches.values()],
      limit: limit + 1,
      since: asOf - recommendationWindowMs,
      asOf,
      after,
    })
    const items = rows.slice(0, limit)
    const last = items.at(-1)
    return {
      items,
      nextPosition:
        rows.length > limit && last
          ? {
              id: last.id,
              publishedAt: last.publishedAt,
              score: last.score,
              asOf,
            }
          : null,
    }
  }

export type GetForYouFeed = ReturnType<typeof createGetForYouFeed>
