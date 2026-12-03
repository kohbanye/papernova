import { researchAreaSchema } from "@papernova/domain/interests"
import { z } from "zod"

export const interestsSchema = z.object({ interestKeys: z.array(z.string()) })
export const interestPreferencesSchema = interestsSchema.extend({
  researchAreas: z.array(researchAreaSchema),
})

export type InterestPreferences = z.infer<typeof interestPreferencesSchema>
