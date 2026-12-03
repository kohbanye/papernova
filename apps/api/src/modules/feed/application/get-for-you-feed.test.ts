import { feedPageSizeSchema } from "@papernova/domain/feed"
import { expect, it, vi } from "vitest"
import { createGetForYouFeed, type ForYouReader } from "./get-for-you-feed"

it("uses nearby interests without requiring a matching key", async () => {
  const readPapers = vi.fn<ForYouReader["readPapers"]>().mockResolvedValue([])
  const getFeed = createGetForYouFeed(
    {
      readPapers,
      readInterests: async () => ({
        selectedKeys: ["robot-learning"],
        catalog: [
          { key: "robot-learning", label: "Robot learning", parentKey: null, vector: [1, 0] },
          {
            key: "reinforcement-learning",
            label: "Reinforcement learning",
            parentKey: null,
            vector: [0.8, 0.6],
          },
          { key: "astrophysics", label: "Astrophysics", parentKey: null, vector: [0, 1] },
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
          key: "robot-learning",
          selectedKey: "robot-learning",
          label: "Robot learning",
          similarity: 1,
        },
        {
          key: "reinforcement-learning",
          selectedKey: "robot-learning",
          label: "Robot learning",
          similarity: 0.8,
        },
      ],
    }),
  )
})
