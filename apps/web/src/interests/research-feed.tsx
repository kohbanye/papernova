import { interestPreferencesSchema, type InterestPreferences } from "@papernova/contract"
import { useEffect, useState } from "react"
import { LatestFeed } from "../latest-feed"
import { InterestPicker } from "./interest-picker"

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
        const response = await fetch("/api/me/interests", { signal: controller.signal })
        if (!response.ok) {
          throw new Error("Could not load interests")
        }
        const interests = interestPreferencesSchema.parse(await response.json())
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
  if (editing || interestKeys.length === 0) {
    return (
      <InterestPicker
        initialInterestKeys={interestKeys}
        researchAreas={researchAreas}
        onCancel={interestKeys.length ? () => setEditing(false) : undefined}
        onSave={(saved) => {
          setPreferences({ ...preferences, interestKeys: saved })
          setEditing(false)
        }}
      />
    )
  }

  return (
    <>
      <button type="button" className="mt-6 text-sm underline" onClick={() => setEditing(true)}>
        Edit research interests
      </button>
      <LatestFeed />
    </>
  )
}
