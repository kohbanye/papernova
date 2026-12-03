import { topics, userTopics } from "@papernova/db"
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
          .select({ topicId: userTopics.topicId })
          .from(userTopics)
          .where(eq(userTopics.userId, userId))
      ).map(({ topicId }) => topicId),
    replaceTopicIds: async (userId, topicIds) => {
      await db.batch([
        db.delete(userTopics).where(eq(userTopics.userId, userId)),
        db.insert(userTopics).values(topicIds.map((topicId) => ({ userId, topicId }))),
      ])
    },
  }
}
