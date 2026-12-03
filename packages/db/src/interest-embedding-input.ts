import { sql } from "drizzle-orm"
import { interestOpenAlexTopics, interests, topics } from "./schema"

export const interestEmbeddingInputSql = sql<string>`
  ${interests.label} || char(10) || ${interests.description} || coalesce((
    select char(10) || group_concat(topic_text, char(10))
    from (
      select ${topics.name} || ': ' || substr(${topics.description}, 1, 160) as topic_text
      from ${interestOpenAlexTopics}
      join ${topics} on ${topics.id} = ${interestOpenAlexTopics.topicId}
      where ${interestOpenAlexTopics.interestKey} = ${interests.key}
      order by ${interestOpenAlexTopics.topicId}
    )
  ), '')
`
