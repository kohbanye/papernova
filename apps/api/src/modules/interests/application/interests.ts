import { interestSelectionSchema } from "@papernova/domain/interests"

export type InterestStore = {
  getInterestKeys: (userId: string) => Promise<string[]>
  saveInterestKeys: (userId: string, interestKeys: string[]) => Promise<void>
}

export const createInterestUseCases = (store: InterestStore) => ({
  getInterestKeys: store.getInterestKeys,
  saveInterests: async (userId: string, interestKeys: string[]) => {
    const selection = interestSelectionSchema.safeParse(interestKeys)
    if (!selection.success) {
      return { error: "Choose at least one research area and themes from the selected areas" }
    }
    await store.saveInterestKeys(userId, selection.data)
    return { interestKeys: selection.data }
  },
})

export type InterestUseCases = ReturnType<typeof createInterestUseCases>
