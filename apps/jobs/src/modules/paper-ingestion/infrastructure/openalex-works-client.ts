import { z } from "zod"
import type { WorkEntry, WorksPage } from "../application/ingest-recent-works"

const locationSchema = z.object({
  landing_page_url: z.string().nullish(),
  doi: z.string().nullish(),
  source: z.object({ type: z.string().nullish() }).nullish(),
})

const workSchema = z.object({
  id: z.string().regex(/^https:\/\/openalex\.org\/W\d+$/),
  doi: z.string().nullish(),
  title: z.string().trim().min(1),
  publication_date: z.iso.date(),
  updated_date: z.string(),
  type: z.enum(["article", "review", "preprint"]),
  primary_location: locationSchema.nullish(),
  locations: z.array(locationSchema).nullish(),
  authorships: z.array(
    z.object({ author: z.object({ display_name: z.string().nullish() }).nullish() }),
  ),
})

const pageSchema = z.object({
  meta: z.object({ next_cursor: z.string().min(1).nullable() }),
  results: z.array(z.unknown()).max(30),
})

const arxivIdFrom = (value: string) =>
  /^(?:https?:\/\/(?:www\.|export\.)?arxiv\.org\/abs\/|https?:\/\/doi\.org\/10\.48550\/arxiv\.)(\d{4}\.\d{4,5}|[a-z][\w.-]*\/\d{7})(?:v\d+)?\/?$/i
    .exec(value)?.[1]
    ?.toLowerCase()

const normalize = (input: unknown): WorkEntry[] => {
  const parsed = workSchema.safeParse(input)
  if (!parsed.success) {
    return []
  }

  const work = parsed.data
  const authors = work.authorships.flatMap(({ author }) => {
    const name = author?.display_name?.trim()
    return name ? [name] : []
  })
  const publishedAt = Date.parse(work.publication_date)
  const updatedAt = Date.parse(
    work.updated_date.endsWith("Z") || /[+-]\d\d:\d\d$/.test(work.updated_date)
      ? work.updated_date
      : `${work.updated_date}Z`,
  )
  if (!authors.length || !Number.isFinite(publishedAt) || !Number.isFinite(updatedAt)) {
    return []
  }

  const arxivIds = new Set(
    [
      work.doi,
      ...[work.primary_location, ...(work.locations ?? [])].flatMap((location) => [
        location?.landing_page_url,
        location?.doi,
      ]),
    ].flatMap((value) => {
      const id = value ? arxivIdFrom(value) : undefined
      return id ? [id] : []
    }),
  )
  const doi = work.doi
    ?.replace(/^https?:\/\/doi\.org\//i, "")
    .trim()
    .toLowerCase()
  const sourceUrl =
    [work.primary_location?.landing_page_url, work.doi, work.id].find(
      (url) => z.httpUrl().safeParse(url).success,
    ) ?? work.id
  const publicationType =
    work.type === "preprint" ? "preprint" : work.primary_location?.source?.type
  if (
    publicationType !== "preprint" &&
    publicationType !== "journal" &&
    publicationType !== "conference"
  ) {
    return []
  }

  return [
    {
      workId: work.id,
      doi: doi?.startsWith("10.") ? doi : null,
      arxivId: arxivIds.size === 1 ? [...arxivIds][0] : null,
      title: work.title,
      authors,
      publishedAt,
      updatedAt,
      publicationType,
      sourceUrl,
    },
  ]
}

export const createOpenAlexWorksClient =
  (apiKey: string, request = fetch) =>
  async (from: string, through: string, cursor: string): Promise<WorksPage> => {
    const url = new URL("https://api.openalex.org/works")
    url.search = new URLSearchParams({
      filter: `from_publication_date:${from},to_publication_date:${through},type:article|review|preprint,is_retracted:false`,
      sort: "publication_date:desc",
      per_page: "30",
      cursor,
      select:
        "id,doi,title,publication_date,updated_date,type,primary_location,locations,authorships",
    }).toString()
    const response = await request(url, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) {
      throw new Error(`OpenAlex works returned HTTP ${response.status}`)
    }
    const page = pageSchema.parse(await response.json())
    if (page.meta.next_cursor === cursor) {
      throw new Error("OpenAlex works cursor did not advance")
    }
    return { entries: page.results.flatMap(normalize), nextCursor: page.meta.next_cursor }
  }
