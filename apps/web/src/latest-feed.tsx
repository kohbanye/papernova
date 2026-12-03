import { PaperFeed } from "./paper-feed"

export const LatestFeed = () => (
  <PaperFeed
    name="Latest"
    endpoint="/api/feed/latest"
    queryKey={["latest-feed"]}
    emptyMessage="No papers yet."
  />
)
