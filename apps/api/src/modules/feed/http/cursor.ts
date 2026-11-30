import { z } from "zod"
import { paperPositionSchema, type PaperPosition } from "@papernova/domain/feed"

const cursorPrefix = "v1."
// Leave room for Base64 and JSON escaping a 100-code-unit paper ID.
const maxCursorLength = 1024
const encoder = new TextEncoder()
const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: false })

export const encodeCursor = ({ publishedAt, id }: PaperPosition): string => {
  const bytes = encoder.encode(JSON.stringify([publishedAt, id]))
  const encoded = btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "")
  return cursorPrefix + encoded
}

export const cursorSchema = z
  .preprocess(
    (input) => {
      if (typeof input !== "string" || input.length === 0 || input.length > maxCursorLength) {
        return undefined
      }
      try {
        let json: string
        if (input.startsWith(cursorPrefix)) {
          const encoded = input.slice(cursorPrefix.length)
          if (!/^[A-Za-z0-9_-]+$/.test(encoded)) {
            return undefined
          }
          const bytes = atob(encoded.replaceAll("-", "+").replaceAll("_", "/"))
          json = decoder.decode(Uint8Array.from(bytes, (byte) => byte.charCodeAt(0)))
        } else {
          // Previously issued cursors used standard Base64 of a Latin-1 string.
          json = atob(input)
        }
        const decoded: unknown = JSON.parse(json)
        return decoded
      } catch {
        return undefined
      }
    },
    z.tuple([z.unknown(), z.unknown()]),
  )
  .transform(([publishedAt, id]) => ({ publishedAt, id }))
  .pipe(paperPositionSchema)
  .optional()
