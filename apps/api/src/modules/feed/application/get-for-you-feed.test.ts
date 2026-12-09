import { feedPageSizeSchema } from "@papernova/domain/feed"
import { expect, it, vi } from "vitest"
import { createGetForYouFeed, type ForYouReader } from "./get-for-you-feed"

it("uses nearby interests without requiring a matching key", async () => {
  const readPapers = vi.fn<ForYouReader["readPapers"]>().mockResolvedValue([])
  const getFeed = createGetForYouFeed(
    {
      readPapers,
      readInterests: async () => ({
        selectedIds: [1],
        catalog: [
          { id: 1, key: "robot-learning", label: "Robot learning", parentId: null, vector: [1, 0] },
          {
            id: 2,
            key: "reinforcement-learning",
            label: "Reinforcement learning",
            parentId: null,
            vector: [0.8, 0.6],
          },
          { id: 3, key: "astrophysics", label: "Astrophysics", parentId: null, vector: [0, 1] },
        ],
      }),
    },
    () => 100,
  )

  await getFeed({ userId: "reader", limit: feedPageSizeSchema.parse(5) })

  expect(readPapers).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      asOf: 100,
      limit: 6,
      matches: [
        {
          interestId: 1,
          selectedKey: "robot-learning",
          label: "Robot learning",
          similarity: 1,
        },
        {
          interestId: 2,
          selectedKey: "robot-learning",
          label: "Robot learning",
          similarity: 0.8,
        },
      ],
    }),
  )
})
