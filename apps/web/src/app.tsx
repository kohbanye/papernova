import { AccountPanel } from "./auth/account-panel"
import { authClient } from "./auth/auth-client"
import { ResearchFeed } from "./interests/research-feed"

export const App = () => {
  const { data: session, isPending } = authClient.useSession()

  return (
    <main className="mx-auto max-w-3xl px-6 py-20">
      <h1 className="text-4xl font-semibold tracking-tight">PaperNova</h1>
      <p className="mt-4 text-lg text-muted-foreground">Stay ahead of research.</p>
      <AccountPanel />
      {!isPending && session && <ResearchFeed key={session.user.id} userId={session.user.id} />}
    </main>
  )
}
