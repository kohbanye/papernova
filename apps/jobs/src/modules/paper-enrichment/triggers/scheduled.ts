import type { enrichPapers } from "../application/enrich-papers"

export const runScheduledPaperEnrichment = async (
  scheduledTime: number,
  run: (scheduledTime: number) => ReturnType<typeof enrichPapers>,
) => {
  console.log("openalex_enrichment_finished", await run(scheduledTime))
}
