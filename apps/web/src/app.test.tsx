// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { renderWithQueryClient } from "./test/render-with-query-client"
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

  renderWithQueryClient(<App />)

  expect(screen.getByRole("button", { name: "Continue with Google" })).toBeDefined()
  expect(screen.queryByRole("heading", { name: "Latest" })).toBeNull()
  expect(fetchMock).not.toHaveBeenCalled()
})

it.each([false, true])(
  "opens For You after onboarding with a theme selected: %s",
  async (chooseTheme) => {
    const interestKeys = chooseTheme ? ["robotics", "robot-learning"] : ["robotics"]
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
      .mockResolvedValueOnce(Response.json({ interestKeys: [] }))
      .mockResolvedValueOnce(
        Response.json({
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
        }),
      )
      .mockResolvedValueOnce(Response.json({ interestKeys }))
      .mockResolvedValueOnce(Response.json({ items: [], nextCursor: null }))
    vi.stubGlobal("fetch", fetchMock)

    renderWithQueryClient(<App />)

    const area = await screen.findByRole("checkbox", { name: "Robotics" })
    expect(screen.queryByRole("heading", { name: "Latest" })).toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    fireEvent.click(area)
    fireEvent.click(screen.getByRole("button", { name: "Next" }))

    expect(screen.queryByRole("checkbox", { name: "AI agents" })).toBeNull()
    const theme = screen.getByRole("checkbox", { name: "Robot learning" })
    if (chooseTheme) {
      fireEvent.click(theme)
    }
    fireEvent.click(screen.getByRole("button", { name: "View feed" }))

    await screen.findByText(/No recommendations yet/)
    expect(fetchMock).toHaveBeenNthCalledWith(3, "/api/me/interests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ interestKeys }),
    })
  },
)
