import { expect, it, vi } from "vitest"
import { createRxivClient } from "./rxiv-client"

it.each(["biorxiv", "medrxiv"] as const)(
  "decodes %s bibliographic metadata and advances over invalid rows",
  async (server) => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        messages: [{ status: "ok", cursor: 30, total: "33" }],
        collection: [
          {
            doi: "10.1101/2026.11.30.123456",
            title: "A preprint",
            authors: "A. Author; B. Author",
            date: "2026-11-30",
            version: "2",
            abstract: "Not used",
          },
          { doi: null },
        ],
      }),
    )

    const result = await createRxivClient(server, request)("2026-11-28", "2026-11-30", "30")

    expect(request.mock.calls[0][0]).toBe(
      `https://api.biorxiv.org/details/${server}/2026-11-28/2026-11-30/30`,
    )
    expect(result.nextCursor).toBe("32")
    expect(result.entries).toEqual([
      {
        doi: "10.1101/2026.11.30.123456",
        arxivId: null,
        title: "A preprint",
        authors: ["A. Author", "B. Author"],
        publishedAt: Date.parse("2026-11-30"),
        updatedAt: Date.parse("2026-11-30"),
        publicationType: "preprint",
        sourceUrl: "https://doi.org/10.1101/2026.11.30.123456",
        sourceVersion: {
          number: 2,
          url: `https://www.${server}.org/content/10.1101/2026.11.30.123456v2`,
        },
      },
    ])
  },
)

it("accepts the official empty interval response", async () => {
  const request = vi.fn<typeof fetch>().mockResolvedValue(
    Response.json({
      messages: [{ status: "no posts found" }],
      collection: [],
    }),
  )
  await expect(
    createRxivClient("biorxiv", request)("2026-11-28", "2026-11-30", "*"),
  ).resolves.toEqual({ entries: [], nextCursor: null })
})
