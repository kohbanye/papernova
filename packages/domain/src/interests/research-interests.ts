import { z } from "zod"

const researchOptionSchema = z.object({ key: z.string(), label: z.string() })

export const researchAreaSchema = researchOptionSchema.extend({
  themes: z.array(researchOptionSchema),
})

type ResearchOption = z.infer<typeof researchOptionSchema>
export type ResearchArea = z.infer<typeof researchAreaSchema>
export type CatalogEntry = ResearchOption & { parentKey: string | null }

export const groupResearchAreas = (entries: CatalogEntry[]): ResearchArea[] => {
  const themesByParent = new Map<string, ResearchOption[]>()
  for (const { key, label, parentKey } of entries) {
    if (parentKey !== null) {
      const themes = themesByParent.get(parentKey) ?? []
      themes.push({ key, label })
      themesByParent.set(parentKey, themes)
    }
  }

  return entries
    .filter(({ parentKey }) => parentKey === null)
    .map(({ key, label }) => ({ key, label, themes: themesByParent.get(key) ?? [] }))
}

export const createInterestSelectionSchema = (areas: ResearchArea[]) =>
  z
    .array(z.string())
    .min(1)
    .refine((keys) => {
      const selected = new Set(keys)
      const selectedAreas = areas.filter(({ key }) => selected.has(key))
      const allowed = new Set(
        selectedAreas.flatMap(({ key, themes }) => [key, ...themes.map((theme) => theme.key)]),
      )
      return (
        selectedAreas.length > 0 &&
        selected.size === keys.length &&
        keys.every((key) => allowed.has(key))
      )
    }, "Choose at least one research area and themes from the selected areas")
