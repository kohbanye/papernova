export const embeddingModel = "@cf/baai/bge-small-en-v1.5"
export const embeddingDimensions = 384
export const recommendationWindowMs = 30 * 24 * 60 * 60 * 1000

export type EmbeddedInterest = {
  key: string
  label: string
  parentKey: string | null
  vector: number[]
}

export const interestEmbeddingInput = (label: string, description: string) =>
  `${label}\n${description}`

export const cosineSimilarity = (left: number[], right: number[]) => {
  if (left.length !== right.length) {
    return 0
  }
  let product = 0
  let leftSize = 0
  let rightSize = 0
  for (let index = 0; index < left.length; index++) {
    const value = left[index]
    const other = right[index]
    product += value * other
    leftSize += value * value
    rightSize += other * other
  }
  return leftSize && rightSize
    ? Math.max(-1, Math.min(1, product / Math.sqrt(leftSize * rightSize)))
    : 0
}
