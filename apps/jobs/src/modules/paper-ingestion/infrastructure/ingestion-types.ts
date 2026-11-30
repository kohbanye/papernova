import type { Paper } from "@papernova/domain/paper"

export type IngestionCheckpoint = {
  windowStart: number | null
  windowEnd: number | null
  nextOffset: number
  revision: number
  lastSuccessAt: number | null
}

export type PaperPageRequest = {
  start: number
  end: number
  offset: number
  limit: number
}

export type PaperEntry = Omit<Paper, "id"> & {
  identifier: string
  version: number
  updatedAt: number
  versionUrl: string
}

export type FetchPaperPage = (
  request: PaperPageRequest,
) => Promise<{ entries: PaperEntry[]; hasMore: boolean }>

export type WorkEntry = Omit<Paper, "id"> & {
  sourceVersion?: { number: number; url: string }
  arxivId: string | null
  updatedAt: number
} & ({ workId: string; doi: string | null } | { workId?: never; doi: string })

export type WorksPage = { entries: WorkEntry[]; nextCursor: string | null }
