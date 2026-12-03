import { topics, userInterests } from "@papernova/db"
import { eq, inArray } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import type { InterestStore } from "../application/interests"

export const createD1InterestStore = (database: D1Database): InterestStore => {
  const db = drizzle(database)
  return {
    listTopics: () => db.select().from(topics).orderBy(topics.name, topics.id).all(),
    findTopicIds: async (topicIds) =>
      (await db.select({ id: topics.id }).from(topics).where(inArray(topics.id, topicIds))).map(
        ({ id }) => id,
      ),
    getTopicIds: async (userId) =>
      (
        await db
          .select({ topicId: userInterests.topicId })
          .from(userInterests)
          .where(eq(userInterests.userId, userId))
      ).map(({ topicId }) => topicId),
    replaceTopicIds: async (userId, topicIds) => {
      await db.batch([
        db.delete(userInterests).where(eq(userInterests.userId, userId)),
        db.insert(userInterests).values(topicIds.map((topicId) => ({ userId, topicId }))),
      ])
    },
  }
}
