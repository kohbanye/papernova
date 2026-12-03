import {
  createInterestSelectionSchema,
  groupResearchAreas,
  type CatalogEntry,
} from "@papernova/domain/interests"

export type InterestStore = {
  listActiveEntries: () => Promise<CatalogEntry[]>
  getInterestKeys: (userId: string) => Promise<string[]>
  saveInterestKeys: (userId: string, interestKeys: string[]) => Promise<void>
}

export const createInterestUseCases = (store: InterestStore) => ({
  getPreferences: async (userId: string) => {
    const [interestKeys, entries] = await Promise.all([
      store.getInterestKeys(userId),
      store.listActiveEntries(),
    ])
    return { interestKeys, researchAreas: groupResearchAreas(entries) }
  },
  saveInterests: async (userId: string, interestKeys: string[]) => {
    const areas = groupResearchAreas(await store.listActiveEntries())
    const selection = createInterestSelectionSchema(areas).safeParse(interestKeys)
    if (!selection.success) {
      return { error: "Choose at least one research area and themes from the selected areas" }
    }
    await store.saveInterestKeys(userId, selection.data)
    return { interestKeys: selection.data }
  },
})

export type InterestUseCases = ReturnType<typeof createInterestUseCases>
