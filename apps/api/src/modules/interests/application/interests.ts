import { topicSelectionSchema } from "@papernova/domain/interests"

export type Topic = { id: string; name: string }

export type InterestStore = {
  listTopics: () => Promise<Topic[]>
  findTopicIds: (topicIds: string[]) => Promise<string[]>
  getTopicIds: (userId: string) => Promise<string[]>
  replaceTopicIds: (userId: string, topicIds: string[]) => Promise<void>
}

export const createInterestUseCases = (store: InterestStore) => ({
  listTopics: store.listTopics,
  getTopicIds: store.getTopicIds,
  saveTopics: async (userId: string, topicIds: string[]) => {
    const selection = topicSelectionSchema.safeParse(topicIds)
    if (!selection.success) {
      return { error: "Choose between 1 and 20 distinct topics" }
    }

    const existing = await store.findTopicIds(selection.data)
    if (existing.length !== selection.data.length) {
      return { error: "One or more topics are unavailable" }
    }

    await store.replaceTopicIds(userId, selection.data)
    return { topicIds: selection.data }
  },
})

export type InterestUseCases = ReturnType<typeof createInterestUseCases>
