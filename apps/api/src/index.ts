import { createApp } from "./app"
import { createFeedModule } from "./modules/feed/module"

export default createApp({ feed: createFeedModule() })
