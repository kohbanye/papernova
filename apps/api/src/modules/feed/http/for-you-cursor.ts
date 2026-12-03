import { paperPositionSchema } from "@papernova/domain/feed"
import { z } from "zod"
import type { ForYouPosition } from "../application/get-for-you-feed"

export const forYouCursorSchema = z
  .string()
  .max(1024)
  .transform((cursor) => {
    const [prefix, asOf, score, publishedAt, ...encodedId] = cursor.split(".")
    try {
      const id = decodeURIComponent(encodedId.join("."))
      if (prefix !== "v1" || !asOf || !score || !publishedAt) {
        return null
      }
      return { asOf: Number(asOf), score: Number(score), publishedAt: Number(publishedAt), id }
    } catch {
      return null
    }
  })
  .pipe(
    paperPositionSchema.extend({
      asOf: z.int().nonnegative(),
      score: z.int().min(0).max(1000),
    }),
  )
  .optional()

export const encodeForYouCursor = ({ asOf, score, publishedAt, id }: ForYouPosition) =>
  `v1.${asOf}.${score}.${publishedAt}.${encodeURIComponent(id)}`
