import { expect, it, vi } from "vitest"
import { createAuthRoutes } from "./auth-routes"

it("passes the original request and session cookies through the auth handler", async () => {
  const handle = vi.fn(
    async (_request: Request) =>
      new Response(null, {
        headers: { "Set-Cookie": "session=example; HttpOnly; Secure" },
      }),
  )
  const app = createAuthRoutes(() => ({ handle, googleEnabled: true }))
  const request = new Request("https://example.com/sign-out", {
    method: "POST",
    headers: { Cookie: "session=example" },
  })

  const response = await app.request(request)
  expect(handle).toHaveBeenCalledExactlyOnceWith(request)
  expect(response.headers.get("set-cookie")).toContain("HttpOnly")
})

it("keeps auth unavailable when its runtime configuration is missing", async () => {
  const app = createAuthRoutes(() => null)
  expect(await (await app.request("/options")).json()).toEqual({ enabled: false, google: false })
  expect((await app.request("/get-session")).status).toBe(503)
})
