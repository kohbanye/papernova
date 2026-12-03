import { users } from "@papernova/db"
import { eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/d1"
import type { InterestStore } from "../application/interests"

export const createD1InterestStore = (database: D1Database): InterestStore => {
  const db = drizzle(database)
  return {
    getInterestKeys: async (userId) => {
      const user = await db
        .select({ interestKeys: users.interestKeys })
        .from(users)
        .where(eq(users.id, userId))
        .get()
      return user?.interestKeys ?? []
    },
    saveInterestKeys: async (userId, interestKeys) => {
      await db.update(users).set({ interestKeys }).where(eq(users.id, userId))
    },
  }
}
