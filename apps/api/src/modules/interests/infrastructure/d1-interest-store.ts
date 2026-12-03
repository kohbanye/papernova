import { userPreferences } from "@papernova/db"
import { eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import type { InterestStore } from "../application/interests"

export const createD1InterestStore = (database: D1Database): InterestStore => {
  const db = drizzle(database)
  return {
    getInterestKeys: async (userId) => {
      const preferences = await db
        .select({ interestKeys: userPreferences.interestKeys })
        .from(userPreferences)
        .where(eq(userPreferences.userId, userId))
        .get()
      return preferences?.interestKeys ?? []
    },
    saveInterestKeys: async (userId, interestKeys) => {
      await db.insert(userPreferences).values({ userId, interestKeys }).onConflictDoUpdate({
        target: userPreferences.userId,
        set: { interestKeys },
      })
    },
  }
}
