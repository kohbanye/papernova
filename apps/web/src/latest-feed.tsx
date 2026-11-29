import { useEffect, useState } from "react"

interface Paper {
  id: string
  title: string
  authors: string[]
  publishedAt: string
  publicationType: "preprint" | "journal" | "conference"
  sourceUrl: string
}

interface LatestPage {
  items: Paper[]
  nextCursor: string | null
}

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" })

const fetchLatest = async (cursor: string | null, signal?: AbortSignal): Promise<LatestPage> => {
  const query = cursor ? "?" + new URLSearchParams({ cursor }) : ""
  const response = await fetch("/api/feed/latest" + query, { signal })
  if (!response.ok) {
    throw new Error("Could not load papers.")
  }
  return response.json()
}

export const LatestFeed = () => {
  const [page, setPage] = useState<LatestPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    fetchLatest(null, controller.signal)
      .then(setPage)
      .catch(() => {
        if (!controller.signal.aborted) {
          setFailed(true)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      })
    return () => controller.abort()
  }, [])

  const loadPage = async () => {
    setLoading(true)
    setFailed(false)
    try {
      const next = await fetchLatest(page?.nextCursor ?? null)
      setPage((current) => ({
        items: [...(current?.items ?? []), ...next.items],
        nextCursor: next.nextCursor,
      }))
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section aria-labelledby="latest-title" className="mt-12">
      <h2 id="latest-title" className="text-2xl font-semibold">
        Latest
      </h2>
      {page?.items.length === 0 && <p className="mt-4 text-muted-foreground">No papers yet.</p>}
      {page && page.items.length > 0 && (
        <ul className="mt-4 space-y-4">
          {page.items.map((paper) => (
            <li key={paper.id}>
              <article className="rounded-lg border border-neutral-200 p-5">
                <p className="text-sm text-muted-foreground">
                  <span className="capitalize">{paper.publicationType}</span>
                  {" · "}
                  <time dateTime={paper.publishedAt}>
                    {dateFormat.format(new Date(paper.publishedAt))}
                  </time>
                </p>
                <h3 className="mt-2 text-lg font-semibold">
                  <a className="hover:underline focus-visible:underline" href={paper.sourceUrl}>
                    {paper.title}
                  </a>
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">{paper.authors.join(", ")}</p>
              </article>
            </li>
          ))}
        </ul>
      )}
      {loading && !page && <output className="mt-4 block">Loading papers…</output>}
      {failed && (
        <p role="alert" className="mt-4">
          Could not load papers.
        </p>
      )}
      {(failed || page?.nextCursor) && (
        <button
          type="button"
          disabled={loading}
          onClick={loadPage}
          className="mt-5 rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-50"
        >
          {loading ? "Loading…" : failed ? "Try again" : "Load more"}
        </button>
      )}
    </section>
  )
}
