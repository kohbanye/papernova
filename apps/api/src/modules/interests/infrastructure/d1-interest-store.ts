import { interests, userInterests } from "@papernova/db"
import { eq, sql } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import type { InterestStore } from "../application/interests"

export const createD1InterestStore = (database: D1Database): InterestStore => {
  const db = drizzle(database)
  return {
    listActiveEntries: () =>
      db
        .select({
          id: interests.id,
          key: interests.key,
          label: interests.label,
          parentId: interests.parentId,
        })
        .from(interests)
        .where(eq(interests.active, true))
        .orderBy(interests.sortOrder, interests.key)
        .all(),
    getInterestKeys: async (userId) =>
      (
        await db
          .select({ interestKey: interests.key })
          .from(userInterests)
          .innerJoin(interests, eq(interests.id, userInterests.interestId))
          .where(eq(userInterests.userId, userId))
          .orderBy(interests.key)
          .all()
      ).map(({ interestKey }) => interestKey),
    saveInterestKeys: async (userId, interestKeys) => {
      await db.batch([
        db.delete(userInterests).where(eq(userInterests.userId, userId)),
        db.insert(userInterests)
          .select(sql`select ${userId}, (select i.id from interests i where i.key = requested.value)
            from json_each(${JSON.stringify(interestKeys)}) requested`),
      ])
    },
  }
}
