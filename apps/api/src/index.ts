import { createApp } from "./app"
import { createGetLatestFeed } from "./modules/feed/application/get-latest-feed"
import { createD1LatestPaperReader } from "./modules/feed/infrastructure/d1-latest-paper-reader"

export default createApp(({ DB }) => createGetLatestFeed(createD1LatestPaperReader(DB)))
