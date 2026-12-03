// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { renderWithQueryClient } from "../test/render-with-query-client"
import { AccountPanel } from "./account-panel"
import { authClient } from "./auth-client"

vi.mock("./auth-client", () => ({
  authClient: {
    useSession: vi.fn(),
    signIn: { social: vi.fn() },
    signOut: vi.fn(),
  },
}))

const fetchOptions = vi.fn<typeof fetch>()
const refetch = vi.fn()
const sessionState = {
  data: null,
  error: null,
  isPending: false,
  isRefetching: false,
  refetch,
} satisfies ReturnType<typeof authClient.useSession>

beforeEach(() => {
  vi.mocked(authClient.useSession).mockReturnValue(sessionState)
  fetchOptions.mockResolvedValue(Response.json({ enabled: true }))
  vi.stubGlobal("fetch", fetchOptions)
})

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
  vi.unstubAllGlobals()
})

describe("AccountPanel", () => {
  it("shows when sign-in is unavailable", async () => {
    fetchOptions.mockResolvedValue(Response.json({ enabled: false }))

    renderWithQueryClient(<AccountPanel />)

    await screen.findByText("Sign-in is currently unavailable.")
    expect(screen.queryByRole("button")).toBeNull()
    expect(fetchOptions).toHaveBeenCalledWith("/api/auth/options", {
      signal: expect.any(AbortSignal),
    })
  })

  it("starts Google sign-in and allows retry after a failure", async () => {
    let rejectRequest!: (error: Error) => void
    const request = new Promise<never>((_resolve, reject) => {
      rejectRequest = reject
    })
    vi.mocked(authClient.signIn.social).mockReturnValue(request)

    renderWithQueryClient(<AccountPanel />)

    const button = await screen.findByRole<HTMLButtonElement>("button", {
      name: "Continue with Google",
    })
    fireEvent.click(button)

    expect(button.disabled).toBe(true)
    expect(authClient.signIn.social).toHaveBeenCalledExactlyOnceWith({
      provider: "google",
      callbackURL: window.location.origin,
      errorCallbackURL: `${window.location.origin}/`,
    })

    await act(async () => rejectRequest(new Error("Offline")))
    expect(screen.getByRole("alert").textContent).toBe(
      "Could not sign in with Google. Please try again.",
    )
    expect(button.disabled).toBe(false)
  })

  it("shows the signed-in user and refreshes the session after sign-out", async () => {
    const now = new Date()
    vi.mocked(authClient.useSession).mockReturnValue({
      ...sessionState,
      data: {
        user: {
          id: "user-1",
          name: "Ada",
          email: "ada@example.com",
          emailVerified: true,
          createdAt: now,
          updatedAt: now,
        },
        session: {
          id: "session-1",
          userId: "user-1",
          token: "token",
          expiresAt: now,
          createdAt: now,
          updatedAt: now,
        },
      },
    })
    vi.mocked(authClient.signOut).mockResolvedValue({ data: { success: true }, error: null })

    renderWithQueryClient(<AccountPanel />)

    const button = await screen.findByRole("button", { name: "Sign out" })
    expect(screen.getByText("Ada")).toBeDefined()
    fireEvent.click(button)

    await waitFor(() => expect(refetch).toHaveBeenCalledTimes(1))
    expect(authClient.signOut).toHaveBeenCalledTimes(1)
  })
})
