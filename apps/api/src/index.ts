import { createApp } from "./app"
import { createAuthModule, resolveSessionUserId } from "./modules/auth/module"
import { createFeedModule } from "./modules/feed/module"
import { createInterestModule } from "./modules/interests/module"

export default createApp({
  feed: createFeedModule(resolveSessionUserId),
  auth: createAuthModule(),
  interests: createInterestModule(resolveSessionUserId),
})
