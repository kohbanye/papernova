import { describe, expect, it, vi } from "vitest"
import { createApp } from "./app"
import { createAuthModule } from "./modules/auth/module"
import type { GetLatestFeed } from "./modules/feed/application/get-latest-feed"
import { createFeedModule } from "./modules/feed/module"
import { createInterestModule } from "./modules/interests/module"

const setup = () => {
  const getLatestFeed = vi.fn<GetLatestFeed>().mockResolvedValue({ items: [], nextPosition: null })
  return {
    app: createApp({
      feed: createFeedModule(() => ({ getLatestFeed })),
      auth: createAuthModule(() => null),
      interests: createInterestModule(async () => null),
    }),
    getLatestFeed,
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
