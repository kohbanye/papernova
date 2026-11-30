import { createApp } from "./app"
import { createAuthModule } from "./modules/auth/module"
import { createFeedModule } from "./modules/feed/module"

export default createApp({ feed: createFeedModule(), auth: createAuthModule() })
