// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { renderWithQueryClient } from "./test/render-with-query-client"
import { LatestFeed } from "./latest-feed"

const paper = {
  id: "arxiv:2601.00001",
  title: "First paper",
  authors: ["An author"],
  publishedAt: "2026-01-01T00:00:00.000Z",
  publicationType: "preprint",
  sourceUrl: "https://arxiv.org/abs/2601.00001",
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe("LatestFeed", () => {
  it("loads and appends the next page", async () => {
    const cursor = "v1.cursor+value"
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ items: [paper], nextCursor: cursor }))
      .mockResolvedValueOnce(
        Response.json({
          items: [{ ...paper, id: "arxiv:2601.00002", title: "Second paper" }],
          nextCursor: null,
        }),
      )
    vi.stubGlobal("fetch", fetchMock)

    renderWithQueryClient(<LatestFeed />)

    expect(screen.getByRole("status").textContent).toBe("Loading papers…")
    const firstLink = await screen.findByRole("link", { name: "First paper" })
    expect(firstLink.getAttribute("href")).toBe(paper.sourceUrl)
    fireEvent.click(screen.getByRole("button", { name: "Load more" }))

    await screen.findByRole("link", { name: "Second paper" })
    expect(screen.getAllByRole("article")).toHaveLength(2)
    expect(screen.queryByRole("button")).toBeNull()
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "/api/feed/latest",
      "/api/feed/latest?cursor=v1.cursor%2Bvalue",
    ])
  })

  it("retries an initial failure and shows the empty state", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(Response.json({ items: [], nextCursor: null }))
    vi.stubGlobal("fetch", fetchMock)

    renderWithQueryClient(<LatestFeed />)

    expect((await screen.findByRole("alert")).textContent).toBe("Could not load papers.")
    fireEvent.click(screen.getByRole("button", { name: "Try again" }))

    expect((await screen.findByText("No papers yet.")).textContent).toBe("No papers yet.")
    expect(screen.queryByRole("alert")).toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
