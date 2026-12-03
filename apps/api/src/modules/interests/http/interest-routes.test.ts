import { expect, it, vi } from "vitest"
import { createInterestUseCases } from "../application/interests"
import { createInterestRoutes } from "./interest-routes"

const setup = (userId: string | null) => {
  const replaceTopicIds = vi.fn().mockResolvedValue(undefined)
  const getTopicIds = vi.fn().mockResolvedValue(["T1"])
  const useCases = createInterestUseCases({
    listTopics: async () => [{ id: "T1", name: "Robotics" }],
    findTopicIds: async (ids) => ids.filter((id) => id === "T1"),
    getTopicIds,
    replaceTopicIds,
  })
  const app = createInterestRoutes(
    () => useCases,
    async () => userId,
  )
  const patch = (topicIds: string[]) =>
    app.request("/me/interests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: "another-user", topicIds }),
    })
  return { app, patch, getTopicIds, replaceTopicIds }
}

it("requires sign-in for interest reads and writes", async () => {
  const { app, patch, getTopicIds, replaceTopicIds } = setup(null)

  expect((await app.request("/topics")).status).toBe(401)
  expect((await app.request("/me/interests")).status).toBe(401)
  expect((await patch(["T1"])).status).toBe(401)
  expect(getTopicIds).not.toHaveBeenCalled()
  expect(replaceTopicIds).not.toHaveBeenCalled()
})

it("reads and replaces topics for the session user", async () => {
  const { app, patch, getTopicIds, replaceTopicIds } = setup("session-user")
  const response = await app.request("/me/interests")
  expect(response.headers.get("Cache-Control")).toBe("no-store")
  expect(await response.json()).toEqual({ topicIds: ["T1"] })
  expect(getTopicIds).toHaveBeenCalledExactlyOnceWith("session-user")

  expect((await patch(["T1"])).status).toBe(200)
  expect(replaceTopicIds).toHaveBeenCalledExactlyOnceWith("session-user", ["T1"])
})

it.each([{ ids: [] }, { ids: ["T1", "T1"] }, { ids: ["missing"] }])(
  "rejects an invalid selection $ids",
  async ({ ids }) => {
    const { patch, replaceTopicIds } = setup("session-user")

    expect((await patch(ids)).status).toBe(400)
    expect(replaceTopicIds).not.toHaveBeenCalled()
  },
)
