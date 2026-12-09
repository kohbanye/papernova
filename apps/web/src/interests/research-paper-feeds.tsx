import { useState } from "react"
import { LatestFeed } from "../latest-feed"
import { PaperFeed } from "../paper-feed"

export const ResearchPaperFeeds = ({
  userId,
  interestKeys,
}: {
  userId: string
  interestKeys: string[]
}) => {
  const [showLatest, setShowLatest] = useState(false)
  const [latestOpened, setLatestOpened] = useState(false)

  return (
    <>
      <nav className="mt-6 flex gap-4" aria-label="Paper feeds">
        <button
          type="button"
          aria-pressed={!showLatest}
          className="text-sm underline"
          onClick={() => setShowLatest(false)}
        >
          For You
        </button>
        <button
          type="button"
          aria-pressed={showLatest}
          className="text-sm underline"
          onClick={() => {
            setLatestOpened(true)
            setShowLatest(true)
          }}
        >
          Latest
        </button>
      </nav>
      <div hidden={showLatest}>
        <PaperFeed
          name="For You"
          endpoint="/api/feed/for-you"
          queryKey={["for-you-feed", userId, interestKeys]}
          emptyMessage="No recommendations yet. You can browse Latest while we match papers to your interests."
        />
      </div>
      {latestOpened && (
        <div hidden={!showLatest}>
          <LatestFeed />
        </div>
      )}
    </>
  )
}
