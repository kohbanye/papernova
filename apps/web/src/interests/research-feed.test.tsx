// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { renderWithQueryClient } from "../test/render-with-query-client"
import { ResearchFeed } from "./research-feed"

const robotics = {
  key: "robotics",
  label: "Robotics",
  themes: [{ key: "robot-learning", label: "Robot learning" }],
}

const paper = {
  id: "paper-1",
  title: "First paper",
  authors: [],
  publishedAt: "2026-01-01T00:00:00.000Z",
  publicationType: "preprint",
  sourceUrl: "https://example.com/papers/1",
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it("keeps the loaded papers and cursor when cancelling interest edits", async () => {
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ interestKeys: ["robotics"] }))
    .mockResolvedValueOnce(Response.json({ items: [], nextCursor: null }))
    .mockResolvedValueOnce(Response.json({ items: [paper], nextCursor: "page-2" }))
    .mockResolvedValueOnce(
      Response.json({
        items: [{ ...paper, id: "paper-2", title: "Second paper" }],
        nextCursor: "page-3",
      }),
    )
    .mockResolvedValueOnce(Response.json({ researchAreas: [robotics] }))
  vi.stubGlobal("fetch", fetchMock)

  renderWithQueryClient(<ResearchFeed userId="test-user" />)

  await screen.findByText(/No recommendations yet/)
  fireEvent.click(screen.getByRole("button", { name: "Latest" }))
  fireEvent.click(await screen.findByRole("button", { name: "Load more" }))
  await screen.findByRole("link", { name: "Second paper" })
  fireEvent.click(screen.getByRole("button", { name: "Edit research interests" }))
  await screen.findByRole("checkbox", { name: "Robotics" })
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }))

  expect(screen.getByRole("link", { name: "Second paper" })).toBeDefined()
  expect(screen.getByRole("button", { name: "Load more" })).toBeDefined()
  expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
    "/api/me/interests",
    "/api/feed/for-you",
    "/api/feed/latest",
    "/api/feed/latest?cursor=page-2",
    "/api/interests",
  ])
})

it("reloads a stale catalog and keeps the parts of the draft that still apply", async () => {
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ interestKeys: [] }))
    .mockResolvedValueOnce(Response.json({ researchAreas: [robotics] }))
    .mockResolvedValueOnce(new Response(null, { status: 400 }))
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ researchAreas: [{ ...robotics, themes: [] }] }))
    .mockResolvedValueOnce(Response.json({ interestKeys: ["robotics"] }))
    .mockResolvedValueOnce(Response.json({ items: [], nextCursor: null }))
  vi.stubGlobal("fetch", fetchMock)

  renderWithQueryClient(<ResearchFeed userId="test-user" />)

  fireEvent.click(await screen.findByRole("checkbox", { name: "Robotics" }))
  fireEvent.click(screen.getByRole("button", { name: "Next" }))
  fireEvent.click(screen.getByRole("checkbox", { name: "Robot learning" }))
  fireEvent.click(screen.getByRole("button", { name: "View feed" }))

  await screen.findByText("Could not reload research areas. Reload them before saving again.")
  expect(screen.queryByRole("button", { name: "View feed" })).toBeNull()
  fireEvent.click(screen.getByRole("button", { name: "Reload research areas" }))

  await screen.findByText(
    "The list of research interests was refreshed. Review your selections before saving.",
  )
  expect(screen.queryByRole("checkbox", { name: "Robot learning" })).toBeNull()
  fireEvent.click(screen.getByRole("button", { name: "View feed" }))

  await screen.findByText(/No recommendations yet/)
  expect(
    fetchMock.mock.calls
      .filter(([, init]) => init?.method === "PATCH")
      .map(([, init]) => init?.body),
  ).toEqual(['{"interestKeys":["robotics","robot-learning"]}', '{"interestKeys":["robotics"]}'])
})

it("offers to reload when the catalog is initially empty", async () => {
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ interestKeys: [] }))
    .mockResolvedValueOnce(Response.json({ researchAreas: [] }))
    .mockResolvedValueOnce(Response.json({ researchAreas: [robotics] }))
  vi.stubGlobal("fetch", fetchMock)

  renderWithQueryClient(<ResearchFeed userId="test-user" />)

  await screen.findByText("Research areas are currently unavailable.")
  fireEvent.click(screen.getByRole("button", { name: "Reload research areas" }))

  await screen.findByRole("checkbox", { name: "Robotics" })
  expect(fetchMock).toHaveBeenCalledTimes(3)
})
