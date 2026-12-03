import { interests, userInterests } from "@papernova/db"
import { eq, sql } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import type { InterestStore } from "../application/interests"

export const createD1InterestStore = (database: D1Database): InterestStore => {
  const db = drizzle(database)
  return {
    listActiveEntries: () =>
      db
        .select({ key: interests.key, label: interests.label, parentKey: interests.parentKey })
        .from(interests)
        .where(eq(interests.active, true))
        .orderBy(interests.sortOrder, interests.key)
        .all(),
    getInterestKeys: async (userId) =>
      (
        await db
          .select({ interestKey: userInterests.interestKey })
          .from(userInterests)
          .where(eq(userInterests.userId, userId))
          .orderBy(userInterests.interestKey)
          .all()
      ).map(({ interestKey }) => interestKey),
    saveInterestKeys: async (userId, interestKeys) => {
      await db.batch([
        db.delete(userInterests).where(eq(userInterests.userId, userId)),
        db
          .insert(userInterests)
          .select(sql`select ${userId}, value from json_each(${JSON.stringify(interestKeys)})`),
      ])
    },
  }
}
