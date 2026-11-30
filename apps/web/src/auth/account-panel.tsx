import { useEffect, useState, type FormEvent } from "react"
import { authClient } from "./auth-client"

type AuthOptions = { enabled: boolean; google: boolean }

const inputClass = "w-full rounded-md border border-neutral-300 px-3 py-2"
const buttonClass =
  "rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"

export const AccountPanel = () => {
  const { data: session, isPending, refetch } = authClient.useSession()
  const [options, setOptions] = useState<AuthOptions | null>(null)
  const [registering, setRegistering] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(() =>
    new URLSearchParams(window.location.search).has("error")
      ? "Could not sign in with Google. Please try again."
      : "",
  )

  useEffect(() => {
    const controller = new AbortController()
    const loadOptions = async () => {
      try {
        const response = await fetch("/api/auth/options", { signal: controller.signal })
        if (!response.ok) {
          throw new Error("Could not load authentication options")
        }
        setOptions((await response.json()) as AuthOptions)
      } catch {
        if (!controller.signal.aborted) {
          setOptions({ enabled: false, google: false })
        }
      }
    }
    void loadOptions()
    return () => controller.abort()
  }, [])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const email = String(fields.get("email") ?? "").trim()
    const password = String(fields.get("password") ?? "")
    const name = String(fields.get("name") ?? "").trim()
    setPending(true)
    setError("")
    const message = registering
      ? "Could not create your account. Check your details and try again."
      : "Could not sign in. Check your email and password and try again."
    try {
      const result = registering
        ? await authClient.signUp.email({ email, password, name })
        : await authClient.signIn.email({ email, password })
      if (result.error) {
        setError(message)
      } else {
        await refetch()
      }
    } catch {
      setError(message)
    } finally {
      setPending(false)
    }
  }

  const signInWithGoogle = async () => {
    setPending(true)
    setError("")
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: window.location.origin,
        errorCallbackURL: `${window.location.origin}/`,
      })
      if (result.error) {
        setError("Could not sign in with Google. Please try again.")
      }
    } catch {
      setError("Could not sign in with Google. Please try again.")
    } finally {
      setPending(false)
    }
  }

  const signOut = async () => {
    setPending(true)
    setError("")
    try {
      const result = await authClient.signOut()
      if (result.error) {
        setError("Could not sign out. Please try again.")
      } else {
        await refetch()
      }
    } catch {
      setError("Could not sign out. Please try again.")
    } finally {
      setPending(false)
    }
  }

  if (!options || isPending) {
    return null
  }

  if (!options.enabled) {
    return <p className="mt-6 text-sm text-muted-foreground">Sign-in is currently unavailable.</p>
  }

  return (
    <section
      className="mt-8 max-w-sm rounded-xl border border-neutral-200 p-5"
      aria-labelledby="account-heading"
    >
      <h2 id="account-heading" className="text-lg font-semibold">
        {session ? "Your account" : registering ? "Create an account" : "Sign in"}
      </h2>
      {session ? (
        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="min-w-0 break-words text-sm">{session.user.name}</p>
          <button className={buttonClass} type="button" disabled={pending} onClick={signOut}>
            Sign out
          </button>
        </div>
      ) : (
        <>
          {options.google && (
            <button
              className="mt-3 w-full rounded-md border border-neutral-300 px-4 py-2 text-sm"
              type="button"
              disabled={pending}
              onClick={signInWithGoogle}
            >
              Continue with Google
            </button>
          )}
          <form key={String(registering)} className="mt-4 grid gap-3" onSubmit={submit}>
            {registering && (
              <label className="grid gap-1 text-sm">
                Name
                <input className={inputClass} name="name" autoComplete="name" required />
              </label>
            )}
            <label className="grid gap-1 text-sm">
              Email
              <input
                className={inputClass}
                name="email"
                type="email"
                autoComplete="email"
                required
              />
            </label>
            <label className="grid gap-1 text-sm">
              Password
              <input
                className={inputClass}
                name="password"
                type="password"
                minLength={registering ? 12 : undefined}
                maxLength={128}
                autoComplete={registering ? "new-password" : "current-password"}
                required
              />
            </label>
            <button className={buttonClass} type="submit" disabled={pending}>
              {registering ? "Create account" : "Sign in"}
            </button>
          </form>
          <button
            className="mt-3 text-sm underline underline-offset-4"
            type="button"
            disabled={pending}
            onClick={() => {
              setRegistering(!registering)
              setError("")
            }}
          >
            {registering ? "Already have an account? Sign in" : "Create an account"}
          </button>
        </>
      )}
      {error && (
        <p className="mt-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}
