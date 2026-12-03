import { z } from "zod"

export const topicSelectionLimit = 20

export const topicSelectionSchema = z
  .array(z.string().min(1))
  .min(1)
  .max(topicSelectionLimit)
  .refine((ids) => new Set(ids).size === ids.length, "Choose each topic only once")
