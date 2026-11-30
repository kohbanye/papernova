import { afterEach, expect, it, vi } from "vitest"
import { fetchArxivPapers } from "./arxiv-client"

afterEach(() => {
  vi.unstubAllGlobals()
})

it("provides the canonical and versioned URLs required by the paper store", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        new Response(`
        <feed xmlns="http://www.w3.org/2005/Atom" xmlns:opensearch="http://a9.com/-/spec/opensearch/1.1/">
          <opensearch:totalResults>1</opensearch:totalResults>
          <opensearch:startIndex>0</opensearch:startIndex>
          <entry>
            <id>http://arxiv.org/abs/2611.00001v2</id>
            <title>A paper</title>
            <author><name>A. Author</name></author>
            <published>2026-11-29T00:00:00Z</published>
            <updated>2026-11-30T00:00:00Z</updated>
          </entry>
        </feed>
      `),
    ),
  )

  const page = await fetchArxivPapers({
    start: Date.parse("2026-11-29T00:00:00Z"),
    end: Date.parse("2026-11-30T00:00:00Z"),
    offset: 0,
    limit: 50,
  })

  expect(page).toMatchObject({
    entries: [
      {
        identifier: "2611.00001",
        version: 2,
        publicationType: "preprint",
        sourceUrl: "https://arxiv.org/abs/2611.00001",
        versionUrl: "https://arxiv.org/abs/2611.00001v2",
      },
    ],
    hasMore: false,
  })
})
