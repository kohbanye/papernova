import { expect, it, vi } from "vitest"
import { createOpenAlexWorksClient } from "./openalex-works-client"

it("queries recent works across fields and extracts exact links to arXiv", async () => {
  const request = vi.fn<typeof fetch>().mockResolvedValue(
    Response.json({
      meta: { next_cursor: "next+cursor" },
      results: [
        {
          id: "https://openalex.org/W123",
          doi: "https://doi.org/10.1234/Example",
          title: "A conference paper",
          publication_date: "2026-11-30",
          updated_date: "2026-11-30T00:00:00",
          type: "article",
          primary_location: { source: { type: "conference" } },
          locations: [{ landing_page_url: "https://arxiv.org/abs/2611.00001v2" }],
          authorships: [{ author: { display_name: "A. Author" } }],
        },
        { id: "https://openalex.org/W124", title: null },
      ],
    }),
  )

  const page = await createOpenAlexWorksClient("test-key", request)("2026-11-28", "2026-11-30", "*")
  expect(page).toMatchObject({
    nextCursor: "next+cursor",
    entries: [
      {
        workId: "https://openalex.org/W123",
        doi: "10.1234/example",
        arxivId: "2611.00001",
        publicationType: "conference",
      },
    ],
  })
  expect(page.entries).toHaveLength(1)
  const url = new URL(String(request.mock.calls[0][0]))
  expect(url.searchParams.get("filter")).toBe(
    "from_publication_date:2026-11-28,to_publication_date:2026-11-30,type:article|review|preprint,is_retracted:false",
  )
  expect(request.mock.calls[0][1]?.headers).toEqual({ Authorization: "Bearer test-key" })
})
