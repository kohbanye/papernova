import { z } from "zod"
import type { PaperEnrichment, PaperLookup } from "../application/enrich-papers"

const workSchema = z.object({
  id: z.string().regex(/^https:\/\/openalex\.org\/W\d+$/),
  topics: z
    .array(
      z.object({
        id: z.string().regex(/^https:\/\/openalex\.org\/T\d+$/),
        display_name: z.string().trim().min(1),
        score: z.number().min(0).max(1),
      }),
    )
    .max(3),
})

export const createOpenAlexClient =
  (apiKey: string, request = fetch) =>
  async ({ scheme, value }: PaperLookup): Promise<PaperEnrichment | null> => {
    const identifier = value.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "").trim()
    const path = identifier.split("/").map(encodeURIComponent).join("/")
    const url = new URL(`https://api.openalex.org/works/${scheme}:${path}`)
    url.searchParams.set("select", "id,topics")
    const response = await request(url, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(5_000),
    })

    if (response.status === 404) {
      return null
    }
    if (!response.ok) {
      throw new Error(`OpenAlex returned HTTP ${response.status}`)
    }

    const work = workSchema.parse(await response.json())
    return {
      workId: work.id,
      topics: work.topics.map(({ id, display_name, score }) => ({ id, name: display_name, score })),
    }
  }
