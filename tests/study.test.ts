import assert from 'node:assert/strict'
import test from 'node:test'
import {
  advance,
  answer,
  bank,
  blank,
  cards,
  expire,
  isCorrect,
  learned,
  newRound,
  questions,
  quickIds,
  quizById,
  restore,
  scenarios,
  score,
  topicKeys,
  weak,
  type Progress,
  type Round,
} from '../src/study'

const now = 1_800_000_000_000
const reload = (p: Progress) => restore(JSON.stringify(p))
const right = (id: string) => quizById[id].answer
const wrong = (id: string) => (right(id) + 1) % 4

test('missing storage starts fresh, while invalid saved data reports an error', () => {
  assert.deepEqual(restore(null), blank())
  assert.throws(() => restore('{'))
  assert.throws(() => restore(JSON.stringify({ ...blank(), theme: 'unknown' })))
  assert.throws(() => restore(JSON.stringify({ ...blank(), records: { q01: { hits: 1 } } })))
  assert.throws(() => newRound('quiz', 'Empty', []))
})

test('an obsolete question or corrupted choice order drops just the resumable round', () => {
  const round = newRound('quiz', 'Quiz', ['q01'])
  const prior = answer({ ...blank(), round: newRound('cards', 'Deck', ['c01']) }, 0, 1, now)
  const badRounds: Round[] = [
    { ...round, ids: ['retired'] },
    { ...round, ids: ['c01'] },
    { ...round, choices: [[0, 1, 1, 3]] },
    { ...round, index: -1 },
    { ...round, index: 1 },
  ]
  for (const invalid of badRounds) {
    assert.deepEqual(reload({ ...prior, round: invalid }), { ...prior, round: null })
  }
})

test('mixed quizzes prioritize two misses and the least-practiced core questions', () => {
  const p = blank()
  for (const { id } of questions) {
    p.records[id] = { attempts: 3, hits: 3, right: true }
  }
  for (const id of ['q01', 'q02', 'q03']) {
    p.records[id] = { attempts: 6, hits: 5, right: false }
  }
  const fresh = ['q04', 'q05', 'q06', 'q07']
  for (const id of fresh) delete p.records[id]
  const ids = quickIds(p)
  assert.equal(new Set(ids).size, 6)
  assert.equal(ids.length, 6)
  assert.deepEqual(ids.filter((id) => fresh.includes(id)).sort(), fresh)
  assert.equal(ids.filter((id) => weak(p, questions).includes(id)).length, 2)
  const ranks = ids.map((id) => ['Learn', 'Apply', 'Prepare'].indexOf(quizById[id].level))
  assert.deepEqual(ranks, [...ranks].sort())
})

test('each topic quiz stays within its six core questions and preserves the selected order', () => {
  for (const topic of topicKeys) {
    const ids = quickIds(blank(), topic)
    assert.deepEqual(
      [...ids].sort(),
      questions
        .filter((q) => q.topic === topic)
        .map((q) => q.id)
        .sort(),
    )
    const round = newRound('quiz', topic, ids, true, now)
    assert.deepEqual(round.ids, ids)
    assert.equal(round.deadline, null)
    for (const choices of round.choices) assert.deepEqual([...choices].sort(), [0, 1, 2, 3])
  }
})

test('quiz feedback survives reload and repeated taps never duplicate answers or history', () => {
  const p: Progress = { ...blank(), theme: 'dark', round: newRound('quiz', 'Quiz', ['q01', 'q02']) }
  assert.equal(advance(p, 0), p)
  assert.equal(answer(p, 1, right('q02')), p)
  assert.equal(answer(p, 0, 4), p)
  const feedback = answer(p, 0, wrong('q01'), now)
  assert.deepEqual(p.records, {})
  assert.equal(feedback.round?.index, 0)
  assert.deepEqual(feedback.records.q01, { hits: 0, attempts: 1, right: false })
  const resumed = reload(feedback)
  assert.deepEqual(resumed, feedback)
  assert.equal(answer(resumed, 0, right('q01')), resumed)
  const next = advance(resumed, 0, now)
  assert.equal(next.round?.index, 1)
  assert.equal(advance(next, 0), next)
  assert.equal(answer(next, 0, wrong('q01')), next)
  const last = answer(next, 1, right('q02'), now)
  assert.equal(last.sessions.length, 0)
  const result = advance(last, 1, now + 10)
  assert.equal(result.round?.done, true)
  assert.deepEqual(result.sessions, [{ mode: 'quiz', title: 'Quiz', at: now + 10, score: 1, total: 2 }])
  assert.equal(advance(result, 1), result)
  assert.equal(answer(result, 1, wrong('q02')), result)
  assert.deepEqual(reload(result), result)
})

test('review clears a previous scenario miss while retaining lifetime attempts', () => {
  const first = answer({ ...blank(), round: newRound('exam', 'Exam', ['s01']) }, 0, wrong('s01'), now)
  assert.deepEqual(weak(first, bank), ['s01'])
  const review = newRound('review', 'Review', weak(first, bank))
  const feedback = answer({ ...first, round: review }, 0, right('s01'), now + 1)
  assert.equal(feedback.round?.done, false)
  const done = advance(feedback, 0, now + 2)
  assert.deepEqual(weak(done, bank), [])
  assert.equal(learned(done, bank), 1)
  assert.deepEqual(done.records.s01, { attempts: 2, hits: 1, right: true })
  assert.deepEqual(
    done.sessions.map((s) => s.score),
    [1, 0],
  )
})

test('flashcard ratings advance automatically and remain separate from quiz scores', () => {
  const deck = newRound('cards', 'Deck', ['c01', 'c02'])
  const [again, known] = deck.ids
  const start = { ...blank(), round: deck }
  assert.equal(answer(start, 0, 2), start)
  const rated = answer(start, 0, 0, now)
  assert.equal(rated.round?.index, 1)
  assert.equal(answer(rated, 0, 1), rated)
  const done = answer(reload(rated), 1, 1, now + 1)
  assert.equal(done.round?.done, true)
  assert.equal(done.sessions[0].score, 1)
  assert.deepEqual(weak(done, cards), [again])
  assert.equal(learned(done, cards), 1)
  assert.equal(done.records[known].right, true)
  assert.deepEqual(weak(done, bank), [])
  assert.equal(learned(done, bank), 0)
  const retry = newRound('cards', 'Card review', weak(done, cards))
  const updated = answer({ ...done, round: retry }, 0, 1, now + 2)
  assert.deepEqual(updated.records[again], { attempts: 2, hits: 1, right: true })
  assert.equal(learned(updated, cards), 2)
  assert.deepEqual(weak(updated, cards), [])
})

test('all three exam lengths score by source option, regardless of shuffled display order', () => {
  for (const pool of [scenarios, questions, bank]) {
    const ids = pool.map((q) => q.id)
    const exam = newRound('exam', 'Exam', ids)
    assert.equal(exam.deadline, null)
    assert.deepEqual([...exam.ids].sort(), [...ids].sort())
    let p: Progress = { ...blank(), round: exam }
    assert.equal(expire(p, now), p)
    for (const [i, id] of exam.ids.entries()) {
      const choices = exam.choices[i]
      const correctChoice = choices.find((n) => n === right(id))!
      const updated = answer(p, i, correctChoice, now + i)
      assert.ok(isCorrect(updated.round!, i))
      assert.equal(answer(updated, i, wrong(id)), updated)
      p = updated
    }
    assert.equal(p.round?.done, true)
    assert.equal(score(p.round!), ids.length)
    assert.equal(p.sessions.length, 1)
    assert.equal(p.sessions[0].score, ids.length)
    assert.deepEqual(weak(p, bank), [])
  }
})

test('a timed answer at the deadline expires once and preserves previous attempt counts', () => {
  const exam = newRound('exam', 'Exam', ['q01', 's01', 'q02'], true, now)
  const [first, prior, unseen] = exam.ids
  const deadline = now + 3 * 60_000
  assert.equal(exam.deadline, deadline)
  const p = { ...blank(), round: exam }
  p.records[prior] = { attempts: 2, hits: 2, right: true }
  const partial = reload(answer(p, 0, right(first), deadline - 1))
  assert.equal(expire(partial, deadline - 1), partial)
  const result = answer(partial, 1, right(prior), deadline)
  assert.deepEqual(result, expire(partial, deadline))
  assert.equal(result.round?.timedOut, true)
  assert.equal(result.round?.done, true)
  assert.deepEqual(result.round?.answers, [right(first)])
  assert.deepEqual(result.sessions, [{ mode: 'exam', title: 'Exam', at: deadline, score: 1, total: 3 }])
  assert.deepEqual(result.records[prior], { attempts: 2, hits: 2, right: false })
  assert.deepEqual(result.records[unseen], { attempts: 0, hits: 0, right: false })
  assert.deepEqual(weak(result, bank).sort(), [prior, unseen].sort())
  assert.equal(expire(result, deadline + 1), result)
  assert.equal(answer(result, 1, right(prior), deadline + 1), result)
  assert.deepEqual(reload(result), result)
})

test('reopening after expiry scores a timed exam with no submitted answers exactly once', () => {
  const p = { ...blank(), round: newRound('exam', 'Exam', ['q01'], true, now) }
  const expired = expire(reload(p), now + 90_000)
  assert.equal(expired.sessions[0].score, 0)
  assert.equal(expired.round?.timedOut, true)
  assert.deepEqual(weak(expired, bank), ['q01'])
  assert.deepEqual(expire(reload(expired), now + 95_000), expired)
})

test('history keeps the latest 30 completed rounds and all lifetime attempts', () => {
  let p = blank()
  for (let i = 0; i < 32; i++) {
    const round = newRound('exam', 'Exam', ['q01'])
    p = answer({ ...p, round }, 0, right('q01'), now + i)
  }
  const saved = reload(p)
  assert.equal(saved.sessions.length, 30)
  assert.equal(saved.sessions[0].at, now + 31)
  assert.equal(saved.sessions.at(-1)?.at, now + 2)
  assert.deepEqual(saved.records.q01, { attempts: 32, hits: 32, right: true })
})

test('exam feedback waits until submission and timed selections survive reload', () => {
  const exam = newRound('exam', 'Exam', ['q01', 'q02'], true, now)
  const first = answer({ ...blank(), round: exam }, 0, right(exam.ids[0]), now)
  assert.deepEqual(first.records, {})
  const pending = reload({ ...first, round: { ...first.round!, picked: right(exam.ids[1]) } })
  const end = expire(pending, exam.deadline!)
  assert.equal(end.sessions[0].score, 2)
  assert.equal(end.round?.done, true)
  assert.equal(learned(end, bank), 2)
})

test('invalid stored answer order, deadline, history or index cannot create a broken quiz', () => {
  const r = newRound('quiz', 'Quiz', ['q01'])
  for (const change of [
    { choices: [['0', '1', '2', '3']] },
    { answers: [0, 1] },
    { answers: [8] },
    { deadline: 'bad' },
    { index: 3 },
  ]) {
    assert.equal(restore(JSON.stringify({ ...blank(), round: { ...r, ...change } })).round, null)
  }
  assert.throws(() => restore(JSON.stringify({ ...blank(), sessions: [null] })))
})
