import { z } from "zod"
import { paperSchema, type Paper } from "../../paper/entities/paper"

export const feedPageSize = { min: 1, max: 50, default: 10 } as const

export const feedPageSizeSchema = z
  .int()
  .min(feedPageSize.min)
  .max(feedPageSize.max)
  .brand<"FeedPageSize">()

export const paperPositionSchema = paperSchema
  .pick({ publishedAt: true, id: true })
  .brand<"PaperPosition">()

export type FeedPageSize = z.infer<typeof feedPageSizeSchema>
export type PaperPosition = z.infer<typeof paperPositionSchema>

export const paperPositionOf = (paper: Paper): PaperPosition => paperPositionSchema.parse(paper)
