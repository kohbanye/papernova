import { useInfiniteQuery } from "@tanstack/react-query"

type Paper = {
  id: string
  title: string
  authors: string[]
  publishedAt: string
  publicationType: "preprint" | "journal" | "conference"
  sourceUrl: string
  reason?: { label: string }
}

type FeedPage = {
  items: Paper[]
  nextCursor: string | null
}

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" })

type PaperFeedProps = {
  name: string
  endpoint: string
  queryKey: readonly unknown[]
  emptyMessage: string
}

const fetchPage = async (
  endpoint: string,
  cursor: string | null,
  signal?: AbortSignal,
): Promise<FeedPage> => {
  const query = cursor ? "?" + new URLSearchParams({ cursor }) : ""
  const response = await fetch(endpoint + query, { signal })
  if (!response.ok) {
    throw new Error("Could not load papers.")
  }
  return response.json()
}

export const PaperFeed = ({ name, endpoint, queryKey, emptyMessage }: PaperFeedProps) => {
  const feed = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam, signal }) => fetchPage(endpoint, pageParam, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    gcTime: 0,
  })
  const papers = feed.data?.pages.flatMap(({ items }) => items)
  const loadPage = () => {
    if (feed.data) {
      void feed.fetchNextPage()
    } else {
      void feed.refetch()
    }
  }

  return (
    <section aria-label={name} className="mt-12">
      <h2 className="text-2xl font-semibold">{name}</h2>
      {papers?.length === 0 && <p className="mt-4 text-muted-foreground">{emptyMessage}</p>}
      {papers && papers.length > 0 && (
        <ul className="mt-4 space-y-4">
          {papers.map((paper) => (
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
                {paper.reason && (
                  <p className="mt-3 text-sm">Related to your interest in {paper.reason.label}</p>
                )}
              </article>
            </li>
          ))}
        </ul>
      )}
      {feed.isPending && <output className="mt-4 block">Loading papers…</output>}
      {feed.isError && (
        <p role="alert" className="mt-4">
          Could not load papers.
        </p>
      )}
      {(feed.isError || feed.hasNextPage) && (
        <button
          type="button"
          disabled={feed.isFetching}
          onClick={loadPage}
          className="mt-5 rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-50"
        >
          {feed.isFetching ? "Loading…" : feed.isError ? "Try again" : "Load more"}
        </button>
      )}
    </section>
  )
}
