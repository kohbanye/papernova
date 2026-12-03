import { z } from "zod"

export const interestsSchema = z.object({ interestKeys: z.array(z.string()) })
export { researchAreas } from "@papernova/domain/interests"
