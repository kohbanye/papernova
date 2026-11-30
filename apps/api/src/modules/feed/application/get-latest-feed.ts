import { paperPositionOf, type FeedPageSize, type PaperPosition } from "@papernova/domain/feed"
import type { Paper } from "@papernova/domain/paper"

type GetLatestFeedInput = { limit: FeedPageSize; after?: PaperPosition }

type LatestPaperQuery = {
  limit: number
  after?: PaperPosition
}

// Implementations return papers ordered by publication time and then ID, both descending.
export type LatestPaperReader = (query: LatestPaperQuery) => Promise<Paper[]>

export const createGetLatestFeed =
  (readPapers: LatestPaperReader) =>
  async ({ limit, after }: GetLatestFeedInput) => {
    const rows = await readPapers({ limit: limit + 1, after })
    const items = rows.slice(0, limit)
    const last = items.at(-1)
    return {
      items,
      nextPosition: rows.length > limit && last ? paperPositionOf(last) : null,
    }
  }

export type GetLatestFeed = ReturnType<typeof createGetLatestFeed>
