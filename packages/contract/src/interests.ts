import { z } from "zod"

const topicIds = z.array(z.string())

export const interestsSchema = z.object({ topicIds })
export { topicSelectionLimit } from "@papernova/domain/interests"

export const topicsSchema = z.object({
  topics: z.array(z.object({ id: z.string(), name: z.string() })),
})
