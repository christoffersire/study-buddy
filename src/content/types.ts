export type Topic = 'sterile' | 'tools' | 'safety' | 'surgery' | 'mixed'
export type Card = {
  id: string
  topic: Exclude<Topic, 'mixed'>
  term: string
  meaning: string
  cue: string
  source: string
}
export type Question = {
  id: string
  topic: Topic
  level: 'Learn' | 'Apply' | 'Prepare'
  prompt: string
  options: string[]
  answer: number
  why: string
  source: string
}
