import { interestPreferencesSchema, type InterestPreferences } from "@papernova/contract"
import { useEffect, useState } from "react"
import { LatestFeed } from "../latest-feed"
import { InterestPicker } from "./interest-picker"

const loadPreferences = async (signal?: AbortSignal) => {
  const response = await fetch("/api/me/interests", { signal })
  if (!response.ok) {
    throw new Error("Could not load interests")
  }
  return interestPreferencesSchema.parse(await response.json())
}

export const ResearchFeed = () => {
  const [preferences, setPreferences] = useState<InterestPreferences | null>(null)
  const [editing, setEditing] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)

  useEffect(() => {
    if (loadFailed) {
      return
    }
    const controller = new AbortController()
    const load = async () => {
      try {
        const interests = await loadPreferences(controller.signal)
        if (!controller.signal.aborted) {
          setPreferences(interests)
        }
      } catch {
        if (!controller.signal.aborted) {
          setLoadFailed(true)
        }
      }
    }
    void load()
    return () => controller.abort()
  }, [loadFailed])

  if (loadFailed) {
    return (
      <div className="mt-8">
        <p role="alert">Could not load your research interests.</p>
        <button type="button" className="mt-2 underline" onClick={() => setLoadFailed(false)}>
          Try again
        </button>
      </div>
    )
  }

  if (!preferences) {
    return <output className="mt-8 block">Loading interests…</output>
  }

  const { interestKeys, researchAreas } = preferences
  const onboarded = interestKeys.length > 0
  const refreshCatalog = async () => {
    const refreshed = await loadPreferences()
    setPreferences((current) => current && { ...current, researchAreas: refreshed.researchAreas })
    return refreshed.researchAreas
  }

  return (
    <>
      {editing || !onboarded ? (
        <InterestPicker
          initialInterestKeys={interestKeys}
          researchAreas={researchAreas}
          refreshCatalog={refreshCatalog}
          onCancel={onboarded ? () => setEditing(false) : undefined}
          onSave={(saved) => {
            setPreferences((current) => current && { ...current, interestKeys: saved })
            setEditing(false)
          }}
        />
      ) : (
        <button type="button" className="mt-6 text-sm underline" onClick={() => setEditing(true)}>
          Edit research interests
        </button>
      )}
      {onboarded && <LatestFeed />}
    </>
  )
}
