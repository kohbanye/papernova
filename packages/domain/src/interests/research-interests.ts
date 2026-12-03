import { z } from "zod"

type ResearchOption = { key: string; label: string }
type ResearchArea = ResearchOption & { themes: readonly ResearchOption[] }

export const researchAreas: readonly ResearchArea[] = [
  {
    key: "nlp",
    label: "Natural language processing",
    themes: [
      { key: "llm-reasoning", label: "LLM reasoning" },
      { key: "llm-agents", label: "AI agents" },
      { key: "retrieval-augmented-generation", label: "Search and RAG" },
      { key: "machine-translation", label: "Machine translation" },
    ],
  },
  {
    key: "computer-vision",
    label: "Computer vision",
    themes: [
      { key: "image-generation", label: "Image and video generation" },
      { key: "visual-recognition", label: "Visual recognition" },
      { key: "3d-vision", label: "3D vision" },
      { key: "vision-language", label: "Vision-language models" },
    ],
  },
  {
    key: "machine-learning",
    label: "Machine learning",
    themes: [
      { key: "reinforcement-learning", label: "Reinforcement learning" },
      { key: "representation-learning", label: "Representation learning" },
      { key: "model-efficiency", label: "Model efficiency" },
      { key: "interpretability", label: "Interpretability" },
    ],
  },
  {
    key: "robotics",
    label: "Robotics",
    themes: [
      { key: "robot-learning", label: "Robot learning" },
      { key: "robot-manipulation", label: "Manipulation" },
      { key: "robot-navigation", label: "Navigation and planning" },
    ],
  },
  {
    key: "computer-systems",
    label: "Computer systems",
    themes: [
      { key: "distributed-systems", label: "Distributed systems" },
      { key: "databases", label: "Databases" },
      { key: "security-privacy", label: "Security and privacy" },
    ],
  },
  {
    key: "mathematics",
    label: "Mathematics and statistics",
    themes: [
      { key: "optimization", label: "Optimization" },
      { key: "probability-statistics", label: "Probability and statistics" },
      { key: "applied-mathematics", label: "Applied mathematics" },
    ],
  },
  {
    key: "physics",
    label: "Physics",
    themes: [
      { key: "quantum-physics", label: "Quantum physics" },
      { key: "astrophysics", label: "Astrophysics" },
      { key: "condensed-matter", label: "Condensed matter" },
    ],
  },
  {
    key: "life-sciences",
    label: "Life sciences",
    themes: [
      { key: "genomics", label: "Genomics" },
      { key: "neuroscience", label: "Neuroscience" },
      { key: "computational-biology", label: "Computational biology" },
    ],
  },
  {
    key: "health-sciences",
    label: "Health sciences",
    themes: [
      { key: "clinical-research", label: "Clinical research" },
      { key: "public-health", label: "Public health" },
      { key: "medical-imaging", label: "Medical imaging" },
    ],
  },
]

const catalogSize = researchAreas.reduce((size, area) => size + 1 + area.themes.length, 0)

export const interestSelectionSchema = z
  .array(z.string())
  .min(1)
  .max(catalogSize)
  .refine((keys) => {
    const selected = new Set(keys)
    const areas = researchAreas.filter(({ key }) => selected.has(key))
    const allowed = new Set(
      areas.flatMap(({ key, themes }) => [key, ...themes.map((theme) => theme.key)]),
    )
    return (
      areas.length > 0 && selected.size === keys.length && keys.every((key) => allowed.has(key))
    )
  }, "Choose at least one research area and themes from the selected areas")
