import { z } from "zod"

const nonBlankText = z.string().refine((value) => value.trim().length > 0)
const maxDateMilliseconds = 8_640_000_000_000_000

export const paperSchema = z.object({
  id: nonBlankText.max(100),
  title: nonBlankText,
  authors: z.array(nonBlankText).min(1),
  publishedAt: z.int().min(-maxDateMilliseconds).max(maxDateMilliseconds),
  publicationType: z.enum(["preprint", "journal", "conference"]),
  sourceUrl: z.httpUrl(),
})

export type Paper = z.infer<typeof paperSchema>
