import { cards } from './content/cards'
import { questions } from './content/questions'
import { scenarios } from './content/scenarios'
import type { Topic, Question, Card } from './content/types'

export { cards, questions, scenarios }
export const topics: Record<Topic, string> = {
  sterile: 'Sterile technique',
  tools: 'Instruments',
  safety: 'Anesthesia & patient safety',
  surgery: 'Surgical phases',
  mixed: 'Mixed review',
}
export const topicKeys = Object.keys(topics) as Topic[]
export const bank = [...questions, ...scenarios]
export const quizById: Record<string, Question> = Object.fromEntries(bank.map((q) => [q.id, q]))
export const cardById: Record<string, Card> = Object.fromEntries(cards.map((c) => [c.id, c]))
export const titles = {
  cards: 'Flashcards',
  quiz: 'Quick quiz',
  review: 'Review',
  exam: 'Practice exam',
}
export type Mode = keyof typeof titles
export type Attempt = { attempts: number; hits: number; right: boolean }
export type Round = {
  mode: Mode
  title: string
  ids: string[]
  choices: number[][]
  index: number
  answers: number[]
  picked: number | null
  deadline: number | null
  done: boolean
  timedOut: boolean
}
export type Progress = {
  records: Record<string, Attempt>
  sessions: { title: string; at: number; score: number; total: number; mode: Mode }[]
  round: Round | null
  theme: 'dark' | 'light'
}
export const storageKey = 'hudson.study.v1'
export const blank = (): Progress => ({ records: {}, sessions: [], round: null, theme: 'light' })
export function restore(raw: string | null): Progress {
  if (!raw) return blank()
  const p = JSON.parse(raw) as Progress
  if (
    !p ||
    !['dark', 'light'].includes(p.theme) ||
    !Array.isArray(p.sessions) ||
    !p.records ||
    Array.isArray(p.records) ||
    typeof p.records !== 'object' ||
    p.sessions.some(
      (s) =>
        !s ||
        typeof s.title !== 'string' ||
        !Number.isFinite(s.at) ||
        !Object.hasOwn(titles, s.mode) ||
        !Number.isInteger(s.score) ||
        !Number.isInteger(s.total) ||
        s.total < 1 ||
        s.score < 0 ||
        s.score > s.total,
    ) ||
    Object.values(p.records).some(
      (a) =>
        !a ||
        typeof a.right !== 'boolean' ||
        !Number.isInteger(a.attempts) ||
        !Number.isInteger(a.hits) ||
        a.hits < 0 ||
        a.attempts < a.hits,
    )
  ) {
    throw new Error('Invalid progress')
  }
  const r = p.round
  if (r && !validRound(r)) p.round = null
  return p
}
function validRound(r: Round) {
  const choices = [0, 1, 2, 3]
  const deck = r.mode === 'cards'
  const exam = r.mode === 'exam'
  if (
    !Object.hasOwn(titles, r.mode) ||
    typeof r.title !== 'string' ||
    typeof r.done !== 'boolean' ||
    !Array.isArray(r.ids) ||
    !r.ids.length ||
    new Set(r.ids).size !== r.ids.length ||
    !Number.isInteger(r.index) ||
    r.index < 0 ||
    r.index >= r.ids.length ||
    !Array.isArray(r.answers) ||
    r.answers.length > r.ids.length ||
    !Array.isArray(r.choices) ||
    (r.deadline !== null && (!exam || !Number.isFinite(r.deadline))) ||
    (r.picked != null && (!exam || !choices.includes(r.picked))) ||
    r.answers.some((n) => !(deck ? [0, 1] : choices).includes(n))
  )
    return false
  if (
    r.done
      ? !r.timedOut && r.answers.length !== r.ids.length
      : r.answers.length !== r.index && (exam || deck || r.answers.length !== r.index + 1)
  )
    return false
  return r.ids.every(
    (id, i) =>
      typeof id === 'string' &&
      (deck
        ? Object.hasOwn(cardById, id)
        : Object.hasOwn(quizById, id) &&
          Array.isArray(r.choices[i]) &&
          r.choices[i].length === 4 &&
          choices.every((n) => r.choices[i].includes(n))),
  )
}
export function shuffle<T>(list: T[]) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
export const weak = (p: Progress, pool: { id: string }[]) =>
  pool.filter((x) => p.records[x.id]?.right === false).map((x) => x.id)
export const learned = (p: Progress, pool: { id: string }[]) =>
  pool.filter((x) => p.records[x.id]?.right).length
// Mix in up to two recent misses while favoring questions with fewer attempts.
export function quickIds(p: Progress, topic?: Topic) {
  const pool = shuffle(questions.filter((q) => !topic || q.topic === topic))
  const retry = weak(p, pool).slice(0, 2)
  const ids = [
    ...retry,
    ...pool
      .map((q) => q.id)
      .filter((id) => !retry.includes(id))
      .sort((a, b) => (p.records[a]?.attempts ?? 0) - (p.records[b]?.attempts ?? 0)),
  ].slice(0, 6)
  const rank = { Learn: 0, Apply: 1, Prepare: 2 }
  return shuffle(ids).sort((a, b) => rank[quizById[a].level] - rank[quizById[b].level])
}
export function newRound(
  mode: Mode,
  title: string,
  items: string[],
  timed = false,
  now = Date.now(),
): Round {
  if (!items.length) throw new Error('Choose at least one item')
  const ids = mode === 'quiz' ? items : shuffle(items)
  return {
    mode,
    title,
    ids,
    index: 0,
    choices: ids.map(() => (mode === 'cards' ? [] : shuffle([0, 1, 2, 3]))),
    answers: [],
    picked: null,
    deadline: timed && mode === 'exam' ? now + ids.length * 60000 : null,
    done: false,
    timedOut: false,
  }
}
export const isCorrect = (r: Round, i: number) =>
  r.mode === 'cards' ? r.answers[i] === 1 : r.answers[i] === quizById[r.ids[i]].answer
export const score = (r: Round) => r.ids.filter((_, i) => isCorrect(r, i)).length
function withResult(p: Progress, id: string, right: boolean) {
  const old = p.records[id]
  const record = { attempts: (old?.attempts ?? 0) + 1, hits: (old?.hits ?? 0) + Number(right), right }
  return { ...p, records: { ...p.records, [id]: record } }
}
// Keep exam performance out of the review list until the exam is over.
export function commitExam(p: Progress) {
  const r = p.round
  if (!r || r.mode !== 'exam' || r.done) return p
  return r.answers.reduce((state, _, i) => withResult(state, r.ids[i], isCorrect(r, i)), p)
}
export function selectOption(p: Progress, index: number, choice: number, now = Date.now()) {
  const r = p.round
  if (!r || r.mode !== 'exam' || r.done || index !== r.index || !r.choices[index].includes(choice))
    return p
  if (r.deadline && r.deadline <= now) return expire(p, now)
  return { ...p, round: { ...r, picked: choice } }
}
function finish(p: Progress, round: Round, now: number, timedOut = false): Progress {
  const history = {
    title: round.title,
    mode: round.mode,
    at: now,
    score: score(round),
    total: round.ids.length,
  }
  return {
    ...commitExam({ ...p, round }),
    round: { ...round, done: true, timedOut },
    sessions: [history, ...p.sessions].slice(0, 30),
  }
}
export function expire(p: Progress, now = Date.now()) {
  const r = p.round
  if (!r || r.done || r.deadline === null || r.deadline > now) return p
  const updated = r.picked == null ? r : { ...r, answers: [...r.answers, r.picked], picked: null }
  let result = p
  // Unanswered questions count towards the timed score, but not study attempts.
  for (const id of updated.ids.slice(updated.answers.length)) {
    const prev = result.records[id]
    result = {
      ...result,
      records: {
        ...result.records,
        [id]: { hits: prev?.hits ?? 0, attempts: prev?.attempts ?? 0, right: false },
      },
    }
  }
  return finish(result, updated, now, updated.answers.length < updated.ids.length)
}
export function answer(p: Progress, index: number, choice: number, now = Date.now()) {
  const r = p.round
  if (
    !r ||
    r.done ||
    r.index !== index ||
    r.answers.length !== index ||
    !(r.mode === 'cards' ? [0, 1] : r.choices[index]).includes(choice)
  )
    return p
  if (r.deadline && r.deadline <= now) return expire(p, now)
  const updated = { ...r, picked: null, answers: [...r.answers, choice] }
  if (r.mode === 'exam') return advance({ ...p, round: updated }, index, now)
  const result = withResult({ ...p, round: updated }, r.ids[index], isCorrect(updated, index))
  return r.mode === 'quiz' || r.mode === 'review' ? result : advance(result, index, now)
}
export function advance(p: Progress, index: number, now = Date.now()): Progress {
  const r = p.round
  if (!r || r.done || r.index !== index || r.answers.length <= index) return p
  if (r.index === r.ids.length - 1) return finish(p, r, now)
  return { ...p, round: { ...r, index: index + 1 } }
}
