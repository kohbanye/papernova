import { describe, expect, it, vi } from "vitest"
import { createApp } from "./app"
import { createAuthModule } from "./modules/auth/module"
import type { GetLatestFeed } from "./modules/feed/application/get-latest-feed"
import { createFeedModule } from "./modules/feed/module"
import { createInterestModule } from "./modules/interests/module"

const setup = (userId: string | null = null) => {
  const getLatestFeed = vi.fn<GetLatestFeed>().mockResolvedValue({ items: [], nextPosition: null })
  const getForYouFeed = vi.fn().mockResolvedValue({ items: [], nextPosition: null })
  return {
    app: createApp({
      feed: createFeedModule(
        async () => userId,
        () => ({ getLatestFeed, getForYouFeed }),
      ),
      auth: createAuthModule(() => null),
      interests: createInterestModule(async () => null),
    }),
    getLatestFeed,
    getForYouFeed,
  }
}

describe("GET /api/feed/latest", () => {
  it("uses the default limit and returns an empty page", async () => {
    const { app, getLatestFeed } = setup()

    const response = await app.request("/api/feed/latest")

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ items: [], nextCursor: null })
    expect(getLatestFeed).toHaveBeenCalledExactlyOnceWith({ limit: 10, after: undefined })
  })

  it.each([
    ["limit=51", "limit must be an integer between 1 and 50"],
    ["cursor=invalid!", "Invalid cursor"],
  ])("rejects %s before invoking the use case", async (query, error) => {
    const { app, getLatestFeed } = setup()

    const response = await app.request(`/api/feed/latest?${query}`)

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error })
    expect(getLatestFeed).not.toHaveBeenCalled()
  })
})

describe("GET /api/feed/for-you", () => {
  it("requires authentication", async () => {
    const { app, getForYouFeed } = setup()
    expect((await app.request("/api/feed/for-you")).status).toBe(401)
    expect(getForYouFeed).not.toHaveBeenCalled()
  })

  it("uses the authenticated user and rejects malformed cursors", async () => {
    const { app, getForYouFeed } = setup("reader-1")
    expect((await app.request("/api/feed/for-you?cursor=invalid")).status).toBe(400)
    const response = await app.request("/api/feed/for-you")
    expect(await response.json()).toEqual({ items: [], nextCursor: null })
    expect(response.headers.get("Cache-Control")).toBe("no-store")
    expect(getForYouFeed).toHaveBeenCalledExactlyOnceWith({
      userId: "reader-1",
      limit: 10,
      after: undefined,
    })
  })
})
