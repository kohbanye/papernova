import { cloudflare } from "@cloudflare/vite-plugin"
import { defineConfig } from "vite"

export default defineConfig(({ mode }) => ({
  plugins:
    mode === "test" ? [] : [cloudflare({ persistState: { path: "../../.cloudflare/state" } })],
  server: { host: "127.0.0.1", port: 8787, strictPort: true },
  publicDir: "../web/dist",
}))
