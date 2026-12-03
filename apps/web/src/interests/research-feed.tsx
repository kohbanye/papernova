import { interestCatalogSchema, interestsSchema } from "@papernova/contract"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { ResearchPaperFeeds } from "./research-paper-feeds"
import { InterestPicker } from "./interest-picker"

export const ResearchFeed = ({ userId }: { userId: string }) => {
  const [editing, setEditing] = useState(false)
  const queryClient = useQueryClient()
  const selectionKey = ["user-interests", userId]
  const selection = useQuery({
    queryKey: selectionKey,
    gcTime: 0,
    queryFn: async ({ signal }) => {
      const response = await fetch("/api/me/interests", { signal })
      if (!response.ok) {
        throw new Error("Could not load interests")
      }
      return interestsSchema.parse(await response.json())
    },
  })

  const onboarded = (selection.data?.interestKeys.length ?? 0) > 0
  const picking = editing || (selection.data !== undefined && !onboarded)
  const catalog = useQuery({
    queryKey: ["interest-catalog"],
    enabled: picking,
    queryFn: async ({ signal }) => {
      const response = await fetch("/api/interests", { signal })
      if (!response.ok) {
        throw new Error("Could not load research areas")
      }
      return interestCatalogSchema.parse(await response.json())
    },
  })

  if (!selection.data) {
    return selection.isError ? (
      <div className="mt-8">
        <p role="alert">Could not load your research interests.</p>
        <button type="button" className="mt-2 underline" onClick={() => void selection.refetch()}>
          Try again
        </button>
      </div>
    ) : (
      <output className="mt-8 block">Loading interests…</output>
    )
  }

  return (
    <>
      {picking && catalog.data && (
        <InterestPicker
          initialInterestKeys={selection.data.interestKeys}
          researchAreas={catalog.data.researchAreas}
          refreshCatalog={async () => {
            const refreshed = await catalog.refetch()
            if (!refreshed.isSuccess) {
              throw new Error("Could not reload research areas")
            }
            return refreshed.data.researchAreas
          }}
          onCancel={onboarded ? () => setEditing(false) : undefined}
          onSave={(interestKeys) => {
            queryClient.setQueryData(selectionKey, { interestKeys })
            setEditing(false)
          }}
        />
      )}
      {picking && !catalog.data && (
        <div className="mt-8">
          {catalog.isError ? (
            <>
              <p role="alert">Could not load research areas.</p>
              <button
                type="button"
                className="mt-2 underline"
                onClick={() => void catalog.refetch()}
              >
                Try again
              </button>
            </>
          ) : (
            <output>Loading research areas…</output>
          )}
          {editing && (
            <button type="button" className="ml-4 underline" onClick={() => setEditing(false)}>
              Cancel
            </button>
          )}
        </div>
      )}
      {!picking && (
        <button type="button" className="mt-6 text-sm underline" onClick={() => setEditing(true)}>
          Edit research interests
        </button>
      )}
      {onboarded && (
        <ResearchPaperFeeds userId={userId} interestKeys={selection.data.interestKeys} />
      )}
    </>
  )
}
