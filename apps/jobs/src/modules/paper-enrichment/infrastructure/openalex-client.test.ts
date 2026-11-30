import { expect, it, vi } from "vitest"
import { createOpenAlexClient } from "./openalex-client"

it("looks up an exact arXiv identifier, sends auth in the header, and maps topics", async () => {
  const request = vi.fn<typeof fetch>().mockResolvedValue(
    Response.json({
      id: "https://openalex.org/W1",
      topics: [{ id: "https://openalex.org/T1", display_name: "Robotics", score: 0.9 }],
    }),
  )

  await expect(
    createOpenAlexClient("test-key", request)({ scheme: "arxiv", value: "2611.00001" }),
  ).resolves.toEqual({
    workId: "https://openalex.org/W1",
    topics: [{ id: "https://openalex.org/T1", name: "Robotics", score: 0.9 }],
  })

  const [url, options] = request.mock.calls[0]
  expect(String(url)).toBe("https://api.openalex.org/works/arxiv:2611.00001?select=id%2Ctopics")
  expect(options?.headers).toEqual({ Authorization: "Bearer test-key" })
})

it("treats HTTP 404 as a miss and propagates throttling", async () => {
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(new Response(null, { status: 404 }))
    .mockResolvedValueOnce(new Response(null, { status: 429 }))
  const lookup = createOpenAlexClient("test-key", request)
  const identifier = { scheme: "doi", value: "https://doi.org/10.1000/example" } as const

  await expect(lookup(identifier)).resolves.toBeNull()
  await expect(lookup(identifier)).rejects.toThrow("HTTP 429")
  expect(String(request.mock.calls[0][0])).toBe(
    "https://api.openalex.org/works/doi:10.1000/example?select=id%2Ctopics",
  )
})
