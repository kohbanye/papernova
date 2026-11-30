import { enrichPapers } from "./application/enrich-papers"
import { createD1EnrichmentStore } from "./infrastructure/d1-enrichment-store"
import { createOpenAlexClient } from "./infrastructure/openalex-client"

export const createPaperEnrichmentModule =
  (database: D1Database, apiKey: string) => (scheduledTime: number) =>
    enrichPapers(scheduledTime, {
      ...createD1EnrichmentStore(database),
      lookupWork: createOpenAlexClient(apiKey),
    })
