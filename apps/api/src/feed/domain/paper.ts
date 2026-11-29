export interface Paper {
  id: string
  title: string
  authors: string[]
  publishedAt: number
  publicationType: "preprint" | "journal" | "conference"
  sourceUrl: string
}
