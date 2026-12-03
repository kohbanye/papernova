import { expect, it, vi } from "vitest"
import { createInterestUseCases } from "../application/interests"
import { createInterestRoutes } from "./interest-routes"

const setup = (userId: string | null) => {
  const saveInterestKeys = vi.fn().mockResolvedValue(undefined)
  const getInterestKeys = vi.fn().mockResolvedValue(["robotics"])
  const useCases = createInterestUseCases({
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
  return { app, patch, getInterestKeys, saveInterestKeys }
}

it("requires sign-in for interest reads and writes", async () => {
  const { app, patch, getInterestKeys, saveInterestKeys } = setup(null)

  expect((await app.request("/me/interests")).status).toBe(401)
  expect((await patch(["robotics"])).status).toBe(401)
  expect(getInterestKeys).not.toHaveBeenCalled()
  expect(saveInterestKeys).not.toHaveBeenCalled()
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
])("rejects an invalid selection $ids", async ({ ids }) => {
  const { patch, saveInterestKeys } = setup("session-user")

  expect((await patch(ids)).status).toBe(400)
  expect(saveInterestKeys).not.toHaveBeenCalled()
})
