import { interestsSchema, topicsSchema, topicSelectionLimit } from "@papernova/contract"
import { useEffect, useState } from "react"

type Topic = { id: string; name: string }
type TopicPickerProps = {
  initialTopicIds: string[]
  onCancel?: () => void
  onSave: (topicIds: string[]) => void
}

const maxVisibleTopics = 50

export const TopicPicker = ({ initialTopicIds, onCancel, onSave }: TopicPickerProps) => {
  const [topics, setTopics] = useState<Topic[] | null>(null)
  const [selected, setSelected] = useState(initialTopicIds)
  const [query, setQuery] = useState("")
  const [loadFailed, setLoadFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)

  useEffect(() => {
    if (loadFailed) {
      return
    }
    const controller = new AbortController()
    const load = async () => {
      try {
        const response = await fetch("/api/topics", { signal: controller.signal })
        if (!response.ok) {
          throw new Error("Could not load topics")
        }
        const catalog = topicsSchema.parse(await response.json())
        if (!controller.signal.aborted) {
          setTopics(catalog.topics)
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

  const save = async () => {
    setSaving(true)
    setSaveFailed(false)
    try {
      const response = await fetch("/api/me/interests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topicIds: selected }),
      })
      if (!response.ok) {
        throw new Error("Could not save interests")
      }
      onSave(interestsSchema.parse(await response.json()).topicIds)
    } catch {
      setSaveFailed(true)
    } finally {
      setSaving(false)
    }
  }

  const matches = topics?.filter(({ name }) =>
    name.toLowerCase().includes(query.trim().toLowerCase()),
  )

  return (
    <section className="mt-10 max-w-xl" aria-labelledby="research-interests">
      <h2 id="research-interests" className="text-2xl font-semibold">
        Research interests
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Choose up to {topicSelectionLimit} topics to follow.
      </p>
      {loadFailed ? (
        <div className="mt-4">
          <p role="alert">Could not load topics.</p>
          <button type="button" className="underline" onClick={() => setLoadFailed(false)}>
            Try again
          </button>
        </div>
      ) : matches ? (
        <fieldset className="mt-4 space-y-3" disabled={saving}>
          <label className="grid gap-1 text-sm font-medium">
            Search topics
            <input
              type="search"
              className="rounded-md border px-3 py-2"
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
            />
          </label>
          <output className="block text-sm text-muted-foreground">
            {selected.length} selected
          </output>
          <div className="max-h-72 space-y-1 overflow-auto rounded-md border p-2">
            {matches.length === 0 && <p className="p-2 text-sm">No topics found.</p>}
            {matches.slice(0, maxVisibleTopics).map(({ id, name }) => {
              const checked = selected.includes(id)
              return (
                <label key={id} className="flex items-center gap-3 rounded p-2 hover:bg-muted">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={!checked && selected.length >= topicSelectionLimit}
                    onChange={() =>
                      setSelected((previous) =>
                        checked ? previous.filter((value) => value !== id) : [...previous, id],
                      )
                    }
                  />
                  {name}
                </label>
              )
            })}
          </div>
          {matches.length > maxVisibleTopics && (
            <p className="text-sm text-muted-foreground">
              Showing {maxVisibleTopics} of {matches.length} topics. Search to narrow the list.
            </p>
          )}
          <button
            type="button"
            className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            disabled={selected.length === 0}
            onClick={save}
          >
            {saving ? "Saving…" : "Save interests"}
          </button>
        </fieldset>
      ) : (
        <output className="mt-4 block">Loading topics…</output>
      )}
      {saveFailed && (
        <p className="mt-3" role="alert">
          Could not save interests. Try again.
        </p>
      )}
      {onCancel && (
        <button
          type="button"
          className="mt-3 text-sm underline"
          disabled={saving}
          onClick={onCancel}
        >
          Cancel
        </button>
      )}
    </section>
  )
}
