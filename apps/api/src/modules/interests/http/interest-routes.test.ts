import { expect, it, vi } from "vitest"
import { createInterestUseCases } from "../application/interests"
import { createInterestRoutes } from "./interest-routes"

const setup = (userId: string | null) => {
  const saveInterestKeys = vi.fn().mockResolvedValue(undefined)
  const getInterestKeys = vi.fn().mockResolvedValue(["robotics"])
  const listActiveEntries = vi.fn().mockResolvedValue([
    { id: 1, key: "robotics", label: "Robotics", parentId: null },
    { id: 2, key: "robot-learning", label: "Robot learning", parentId: 1 },
    { id: 3, key: "nlp", label: "Natural language processing", parentId: null },
    { id: 4, key: "llm-agents", label: "AI agents", parentId: 3 },
    { id: 5, key: "retired-theme", label: "Retired theme", parentId: 6 },
  ])
  const useCases = createInterestUseCases({
    listActiveEntries,
    getInterestKeys,
    saveInterestKeys,
  })
  const app = createInterestRoutes(
    () => useCases,
    async () => userId,
  )
  const patch = (interestKeys: string[]) =>
    app.request("/me/interests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: "another-user", interestKeys }),
    })
  return { app, patch, getInterestKeys, saveInterestKeys, listActiveEntries }
}

it("requires sign-in for interest reads and writes", async () => {
  const { app, patch, getInterestKeys, saveInterestKeys, listActiveEntries } = setup(null)

  expect((await app.request("/me/interests")).status).toBe(401)
  expect((await patch(["robotics"])).status).toBe(401)
  expect(getInterestKeys).not.toHaveBeenCalled()
  expect(listActiveEntries).not.toHaveBeenCalled()
  expect(saveInterestKeys).not.toHaveBeenCalled()
})

it("lists the shared catalog without requiring a session", async () => {
  const { app, getInterestKeys } = setup(null)
  const response = await app.request("/interests")
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({
    researchAreas: [
      {
        key: "robotics",
        label: "Robotics",
        themes: [{ key: "robot-learning", label: "Robot learning" }],
      },
      {
        key: "nlp",
        label: "Natural language processing",
        themes: [{ key: "llm-agents", label: "AI agents" }],
      },
    ],
  })
  expect(getInterestKeys).not.toHaveBeenCalled()
})

it("reads and replaces interests for the session user", async () => {
  const { app, patch, getInterestKeys, saveInterestKeys } = setup("session-user")
  const response = await app.request("/me/interests")
  expect(response.headers.get("Cache-Control")).toBe("no-store")
  expect(await response.json()).toEqual({ interestKeys: ["robotics"] })
  expect(getInterestKeys).toHaveBeenCalledExactlyOnceWith("session-user")

  expect((await patch(["robotics", "robot-learning"])).status).toBe(200)
  expect(saveInterestKeys).toHaveBeenCalledExactlyOnceWith("session-user", [
    "robotics",
    "robot-learning",
  ])
})

it.each([
  { ids: [] },
  { ids: ["robotics", "robotics"] },
  { ids: ["missing"] },
  { ids: ["robotics", "llm-agents"] },
  { ids: ["robot-learning"] },
  { ids: ["robotics", "retired-theme"] },
])("rejects an invalid selection $ids", async ({ ids }) => {
  const { patch, saveInterestKeys } = setup("session-user")

  expect((await patch(ids)).status).toBe(400)
  expect(saveInterestKeys).not.toHaveBeenCalled()
})
