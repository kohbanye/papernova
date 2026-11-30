import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { AccountPanel } from "./auth/account-panel"
import { LatestFeed } from "./latest-feed"
import "./index.css"

const App = () => {
  return (
    <main className="mx-auto max-w-3xl px-6 py-20">
      <h1 className="text-4xl font-semibold tracking-tight">PaperNova</h1>
      <p className="mt-4 text-lg text-muted-foreground">Stay ahead of research.</p>
      <AccountPanel />
      <LatestFeed />
    </main>
  )
}

const root = document.getElementById("root")
if (!root) {
  throw new Error("Missing root element")
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
