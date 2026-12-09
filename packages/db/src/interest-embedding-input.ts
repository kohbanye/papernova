import { sql } from "drizzle-orm"
import { interests } from "./schema"

export const interestEmbeddingInputSql = sql<string>`${interests.label} || char(10) || ${interests.description}`
