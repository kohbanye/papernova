import { XMLParser, XMLValidator } from "fast-xml-parser"

const parser = new XMLParser({
  removeNSPrefix: true,
  parseTagValue: false,
  isArray: (name) => name === "entry" || name === "author",
})

interface AtomEntry {
  id?: string
  title?: string
  author?: { name?: string }[]
  published?: string
  updated?: string
}

export const fetchArxivPapers = async () => {
  const url = new URL("https://export.arxiv.org/api/query")
  url.search = new URLSearchParams({
    search_query: "cat:cs.AI OR cat:cs.LG OR cat:cs.CL OR cat:cs.CV OR cat:cs.RO",
    max_results: "15",
    sortBy: "submittedDate",
    sortOrder: "descending",
  }).toString()
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000) })
  if (!response.ok) {
    throw new Error(`arXiv returned HTTP ${response.status}`)
  }

  const xml = await response.text()
  if (XMLValidator.validate(xml) !== true) {
    throw new Error("Invalid arXiv Atom response")
  }
  const { feed } = parser.parse(xml) as { feed?: { entry?: AtomEntry[] } }
  if (!feed) {
    throw new Error("arXiv response is missing its Atom feed")
  }

  return (feed.entry ?? []).map(normalizeEntry)
}

const normalizeEntry = (entry: AtomEntry) => {
  // The API returns versioned IDs in both the modern and legacy arXiv formats.
  const match =
    /^https?:\/\/(?:export\.)?arxiv\.org\/abs\/(\d{4}\.\d{4,5}|[a-z][\w.-]*\/\d{7})v([1-9]\d*)$/i.exec(
      entry.id ?? "",
    )
  const title = typeof entry.title === "string" ? entry.title.replace(/\s+/g, " ").trim() : ""
  const authors = (entry.author ?? []).flatMap(({ name }) =>
    typeof name === "string" && name.trim() ? [name.trim()] : [],
  )
  const publishedAt = Date.parse(entry.published ?? "")
  const updatedAt = Date.parse(entry.updated ?? "")
  const version = Number(match?.[2])
  if (
    !match ||
    !Number.isSafeInteger(version) ||
    !title ||
    !authors.length ||
    !Number.isFinite(publishedAt) ||
    !Number.isFinite(updatedAt)
  ) {
    throw new Error("arXiv returned an entry with invalid paper metadata")
  }

  const identifier = match[1]
  const sourceUrl = `https://arxiv.org/abs/${identifier}`
  return { identifier, version, title, authors, publishedAt, updatedAt, sourceUrl }
}
