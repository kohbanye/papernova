import { researchAreaSchema } from "@papernova/domain/interests"
import { z } from "zod"

export const interestsSchema = z.object({ interestKeys: z.array(z.string()) })
export const interestCatalogSchema = z.object({
  researchAreas: z.array(researchAreaSchema),
})

export type InterestCatalog = z.infer<typeof interestCatalogSchema>
