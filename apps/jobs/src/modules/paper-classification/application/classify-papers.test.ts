import { interestEmbeddingInput } from "@papernova/domain/recommendations"
import { expect, it, vi } from "vitest"
import { createClassifyRecentPapers, type ClassificationStore } from "./classify-papers"

const setup = (vector: number[] | null) => {
  const saveClassification = vi
    .fn<ClassificationStore["saveClassification"]>()
    .mockResolvedValue(undefined)
  const embed = vi.fn(async (_texts: string[]) => [[1, 0]])
  const run = createClassifyRecentPapers({
    embed,
    fingerprint: async () => "catalog-version",
    store: {
      readCatalog: async () => [
        {
          key: "robotics",
          parentKey: null,
          label: "Robotics",
          description: "Robot design",
          embedding: { input: interestEmbeddingInput("Robotics", "Robot design"), vector: [1, 0] },
        },
      ],
      saveInterestEmbeddings: vi.fn(),
      readPending: async () => [{ paperId: "paper", input: "Robots", vector }],
      saveClassification,
      prune: async () => {},
    },
  })
  return { run, embed, saveClassification }
}

it("generates paper vectors and records classifications together", async () => {
  const { run, embed, saveClassification } = setup(null)
  await run(100)
  expect(embed).toHaveBeenCalledExactlyOnceWith(["Robots"])
  expect(saveClassification).toHaveBeenCalledExactlyOnceWith(
    {
      paperId: "paper",
      input: "Robots",
      vector: [1, 0],
      catalogVersion: "catalog-version",
      classifiedAt: 100,
    },
    [expect.objectContaining({ interestKey: "robotics", score: 1 })],
  )
})

it("can reclassify a paper from a saved embedding", async () => {
  const { run, embed, saveClassification } = setup([1, 0])
  await run(100)
  expect(embed).not.toHaveBeenCalled()
  expect(saveClassification).toHaveBeenCalledTimes(1)
})
