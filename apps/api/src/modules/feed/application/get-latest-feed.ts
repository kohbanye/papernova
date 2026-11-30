import type { FeedPageSize, PaperPosition } from "../domain/pagination"
import type { Paper } from "../domain/paper"

export type LatestPaperQuery = {
  limit: number
  after?: PaperPosition
}

// Implementations return papers ordered by publication time and then ID, both descending.
export type LatestPaperReader = (query: LatestPaperQuery) => Promise<Paper[]>

export const createGetLatestFeed =
  (readPapers: LatestPaperReader) =>
  async ({ limit, after }: LatestPaperQuery & { limit: FeedPageSize }) => {
    const rows = await readPapers({ limit: limit + 1, after })
    const items = rows.slice(0, limit)
    const last = items.at(-1)
    return {
      items,
      nextPosition:
        rows.length > limit && last ? { publishedAt: last.publishedAt, id: last.id } : null,
    }
  }

export type GetLatestFeed = ReturnType<typeof createGetLatestFeed>
