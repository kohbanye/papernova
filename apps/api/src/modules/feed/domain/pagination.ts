import { z } from "zod"
import { paperSchema } from "./paper"

export const feedPageSizeSchema = z.int().min(1).max(50).brand<"FeedPageSize">()

export const paperPositionSchema = paperSchema
  .pick({ publishedAt: true, id: true })
  .brand<"PaperPosition">()

export type FeedPageSize = z.infer<typeof feedPageSizeSchema>
export type PaperPosition = z.infer<typeof paperPositionSchema>
