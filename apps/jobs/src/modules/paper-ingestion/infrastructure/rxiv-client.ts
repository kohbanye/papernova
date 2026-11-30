import { z } from "zod"
import type { WorkEntry, WorksPage } from "../application/run-paper-ingestion"

export type RxivServer = "biorxiv" | "medrxiv"

const version = z.coerce.number().int().positive()
const paperSchema = z.object({
  doi: z.string().regex(/^10\.1101\/[^\s]+$/i),
  title: z.string().trim().min(1),
  authors: z.string(),
  date: z.iso.date(),
  version,
})

const pageSchema = z.object({
  messages: z.tuple([
    z.discriminatedUnion("status", [
      z.object({
        status: z.literal("ok"),
        cursor: z.coerce.number().int().nonnegative(),
        total: z.coerce.number().int().nonnegative(),
      }),
      z.object({ status: z.literal("no posts found") }),
    ]),
  ]),
  collection: z.array(z.unknown()),
})

export const createRxivClient =
  (server: RxivServer, request = fetch) =>
  async (from: string, through: string, cursor: string): Promise<WorksPage> => {
    const offset = cursor === "*" ? 0 : Number(cursor)
    if (!Number.isSafeInteger(offset) || offset < 0) {
      throw new Error(`Invalid ${server} cursor`)
    }
    const response = await request(
      `https://api.biorxiv.org/details/${server}/${from}/${through}/${offset}`,
      { signal: AbortSignal.timeout(10_000) },
    )
    if (!response.ok) {
      throw new Error(`${server} returned HTTP ${response.status}`)
    }

    const page = pageSchema.parse(await response.json())
    const [metadata] = page.messages
    if (metadata.status === "no posts found" && !page.collection.length && offset === 0) {
      return { entries: [], nextCursor: null }
    }
    const nextOffset = offset + page.collection.length
    if (
      metadata.status !== "ok" ||
      metadata.cursor !== offset ||
      (!page.collection.length && offset < metadata.total)
    ) {
      throw new Error(`${server} returned inconsistent pagination metadata`)
    }

    const entries = page.collection.flatMap((input): WorkEntry[] => {
      const parsed = paperSchema.safeParse(input)
      if (!parsed.success) {
        return []
      }
      const paper = parsed.data
      const doi = paper.doi.toLowerCase()
      const authors = paper.authors
        .split(";")
        .map((name) => name.trim())
        .filter(Boolean)
      if (!authors.length) {
        return []
      }
      const publishedAt = Date.parse(paper.date)
      return [
        {
          doi,
          arxivId: null,
          title: paper.title,
          authors,
          publishedAt,
          updatedAt: publishedAt,
          publicationType: "preprint",
          sourceUrl: `https://doi.org/${doi}`,
          sourceVersion: {
            number: paper.version,
            url: `https://www.${server}.org/content/${doi}v${paper.version}`,
          },
        },
      ]
    })

    return { entries, nextCursor: nextOffset < metadata.total ? String(nextOffset) : null }
  }
