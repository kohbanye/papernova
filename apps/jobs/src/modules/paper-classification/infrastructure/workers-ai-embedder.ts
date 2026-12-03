import { embeddingDimensions, embeddingModel } from "@papernova/domain/recommendations"
import { z } from "zod"

const responseSchema = z.object({ data: z.array(z.array(z.number()).length(embeddingDimensions)) })
const encoder = new TextEncoder()
const decoder = new TextDecoder()

export const createWorkersAiEmbedder = (ai: Ai) => async (texts: string[]) => {
  const text = texts.map((value) => decoder.decode(encoder.encode(value).slice(0, 500)))
  const { data } = responseSchema.parse(await ai.run(embeddingModel, { text }))
  if (data.length !== text.length) {
    throw new Error("Workers AI returned an unexpected number of embeddings")
  }
  return data.map((vector) => vector.map((value) => Math.round(value * 1e6) / 1e6))
}
