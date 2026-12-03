// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { App } from "./app"
import { authClient } from "./auth/auth-client"

vi.mock("./auth/account-panel", () => ({
  AccountPanel: () => <button type="button">Continue with Google</button>,
}))
vi.mock("./auth/auth-client", () => ({ authClient: { useSession: vi.fn() } }))

const sessionState = {
  data: null,
  error: null,
  isPending: false,
  isRefetching: false,
  refetch: vi.fn(),
} satisfies ReturnType<typeof authClient.useSession>

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it("shows login and never loads Latest for a signed-out visitor", () => {
  vi.mocked(authClient.useSession).mockReturnValue(sessionState)
  const fetchMock = vi.fn()
  vi.stubGlobal("fetch", fetchMock)

  render(<App />)

  expect(screen.getByRole("button", { name: "Continue with Google" })).toBeDefined()
  expect(screen.queryByRole("heading", { name: "Latest" })).toBeNull()
  expect(fetchMock).not.toHaveBeenCalled()
})

it("shows Latest only after the signed-in user saves interests", async () => {
  const now = new Date()
  vi.mocked(authClient.useSession).mockReturnValue({
    ...sessionState,
    data: {
      user: {
        id: "user",
        name: "Ada",
        email: "ada@example.com",
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      },
      session: {
        id: "session",
        userId: "user",
        token: "token",
        expiresAt: now,
        createdAt: now,
        updatedAt: now,
      },
    },
  })
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ topicIds: [] }))
    .mockResolvedValueOnce(Response.json({ topics: [{ id: "T1", name: "Robotics" }] }))
    .mockResolvedValueOnce(Response.json({ topicIds: ["T1"] }))
    .mockResolvedValueOnce(Response.json({ items: [], nextCursor: null }))
  vi.stubGlobal("fetch", fetchMock)

  render(<App />)

  const topic = await screen.findByRole("checkbox", { name: "Robotics" })
  expect(screen.queryByRole("heading", { name: "Latest" })).toBeNull()
  expect(fetchMock).toHaveBeenCalledTimes(2)
  fireEvent.click(topic)
  fireEvent.click(screen.getByRole("button", { name: "Save interests" }))

  await screen.findByText("No papers yet.")
  expect(fetchMock).toHaveBeenNthCalledWith(3, "/api/me/interests", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: '{"topicIds":["T1"]}',
  })
})
