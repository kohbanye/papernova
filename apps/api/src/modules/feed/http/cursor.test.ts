import { describe, expect, it } from "vitest"
import { paperPositionSchema } from "@papernova/domain/feed"
import { cursorSchema, encodeCursor } from "./cursor"

describe("feed cursors", () => {
  it.each(["論文", "a" + String.fromCharCode(1).repeat(99)])("round-trips a valid ID", (id) => {
    const position = paperPositionSchema.parse({ id, publishedAt: 0 })

    expect(cursorSchema.parse(encodeCursor(position))).toEqual(position)
  })

  it("still accepts legacy cursors", () => {
    const legacy = btoa(JSON.stringify([0, "arxiv:2601.00001"]))

    expect(cursorSchema.parse(legacy)).toEqual({ id: "arxiv:2601.00001", publishedAt: 0 })
  })

  it.each(["v1.invalid!", btoa(JSON.stringify([0, ""])), btoa(JSON.stringify([1.5, "paper"]))])(
    "rejects malformed cursor %s",
    (cursor) => {
      expect(cursorSchema.safeParse(cursor).success).toBe(false)
    },
  )
})
