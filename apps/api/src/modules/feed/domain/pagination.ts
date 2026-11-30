import { z } from "zod"

export const feedPageSizeSchema = z.int().min(1).max(50).brand<"FeedPageSize">()

export const paperPositionSchema = z
  .object({
    publishedAt: z.int(),
    id: z.string().min(1).max(100),
  })
  .brand<"PaperPosition">()

export type FeedPageSize = z.infer<typeof feedPageSizeSchema>
export type PaperPosition = z.infer<typeof paperPositionSchema>
