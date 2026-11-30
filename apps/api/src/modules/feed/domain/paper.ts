import type { z } from "zod"
import { storedPaperSchema } from "@papernova/paper-contract"

export const paperSchema = storedPaperSchema
export type Paper = z.infer<typeof paperSchema>
