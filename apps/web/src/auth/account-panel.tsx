import { useEffect, useState } from "react"
import { authClient } from "./auth-client"

type AuthOptions = { enabled: boolean }

const buttonClass =
  "rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"

export const AccountPanel = () => {
  const { data: session, isPending, refetch } = authClient.useSession()
  const [options, setOptions] = useState<AuthOptions | null>(null)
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
          setOptions({ enabled: false })
        }
      }
    }
    void loadOptions()
    return () => controller.abort()
  }, [])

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
        {session ? "Your account" : "Sign in"}
      </h2>
      {session ? (
        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="min-w-0 break-words text-sm">{session.user.name}</p>
          <button className={buttonClass} type="button" disabled={pending} onClick={signOut}>
            Sign out
          </button>
        </div>
      ) : (
        <button
          className={`mt-3 w-full ${buttonClass}`}
          type="button"
          disabled={pending}
          onClick={signInWithGoogle}
        >
          Continue with Google
        </button>
      )}
      {error && (
        <p className="mt-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}
