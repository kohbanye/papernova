import { createClassifyRecentPapers } from "./application/classify-papers"
import { createD1ClassificationStore } from "./infrastructure/d1-classification-store"
import { createWorkersAiEmbedder } from "./infrastructure/workers-ai-embedder"

const fingerprint = async (data: string) => {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(data))
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("")
}

export const createPaperClassificationModule = (database: D1Database, ai: Ai) =>
  createClassifyRecentPapers({
    store: createD1ClassificationStore(database),
    embed: createWorkersAiEmbedder(ai),
    fingerprint,
  })
