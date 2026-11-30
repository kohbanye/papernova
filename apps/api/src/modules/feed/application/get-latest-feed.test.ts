import { describe, expect, it, vi } from "vitest"
import { feedPageSizeSchema, paperPositionSchema } from "@papernova/domain/feed"
import type { Paper } from "@papernova/domain/paper"
import { createGetLatestFeed, type LatestPaperReader } from "./get-latest-feed"

const paper = {
  id: "arxiv:2601.00001",
  title: "A paper",
  authors: ["An author"],
  publishedAt: Date.UTC(2026, 0, 1),
  publicationType: "preprint",
  sourceUrl: "https://arxiv.org/abs/2601.00001",
} satisfies Paper

describe("getLatestFeed", () => {
  it("requests one extra row and positions the cursor at the last visible paper", async () => {
    const after = paperPositionSchema.parse({ id: "newer", publishedAt: paper.publishedAt + 1 })
    const older = { ...paper, id: "older", publishedAt: paper.publishedAt - 1 }
    const read = vi.fn<LatestPaperReader>().mockResolvedValue([paper, older])

    const page = await createGetLatestFeed(read)({ limit: feedPageSizeSchema.parse(1), after })

    expect(read).toHaveBeenCalledExactlyOnceWith({ limit: 2, after })
    expect(page).toEqual({
      items: [paper],
      nextPosition: { id: paper.id, publishedAt: paper.publishedAt },
    })
  })

  it("omits the cursor when the final page is full", async () => {
    const read = vi.fn<LatestPaperReader>().mockResolvedValue([paper])

    await expect(
      createGetLatestFeed(read)({ limit: feedPageSizeSchema.parse(1) }),
    ).resolves.toEqual({
      items: [paper],
      nextPosition: null,
    })
  })
})
