import { cloudflare } from "@cloudflare/vite-plugin"
import { defineConfig } from "vite"

export default defineConfig(({ mode }) => ({
  plugins:
    mode === "test" ? [] : [cloudflare({ persistState: { path: "../../.cloudflare/state" } })],
  server: { port: 8788, strictPort: true },
}))
