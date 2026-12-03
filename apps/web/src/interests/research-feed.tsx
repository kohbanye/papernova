import { interestsSchema } from "@papernova/contract"
import { useEffect, useState } from "react"
import { LatestFeed } from "../latest-feed"
import { TopicPicker } from "./topic-picker"

export const ResearchFeed = () => {
  const [topicIds, setTopicIds] = useState<string[] | null>(null)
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
        const interests = interestsSchema.parse(await response.json())
        if (!controller.signal.aborted) {
          setTopicIds(interests.topicIds)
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

  if (!topicIds) {
    return <output className="mt-8 block">Loading interests…</output>
  }

  if (editing || topicIds.length === 0) {
    return (
      <TopicPicker
        initialTopicIds={topicIds}
        onCancel={topicIds.length ? () => setEditing(false) : undefined}
        onSave={(saved) => {
          setTopicIds(saved)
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
