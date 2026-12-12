import assert from 'node:assert/strict'
import test from 'node:test'
import { cards } from '../src/content/cards'
import { questions } from '../src/content/questions'
import { scenarios } from '../src/content/scenarios'

const bank = [...questions, ...scenarios]
const all = [...cards, ...bank]
const topics = ['sterile', 'tools', 'safety', 'surgery']

function normalize(text: string) {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.?!]+$/, '')
    .trim()
}

function uniqueText(values: string[], label: string) {
  const seen = new Set<string>()
  for (const value of values) {
    const key = normalize(value)
    assert.ok(key && value === value.trim(), `${label} contains blank or untrimmed text`)
    assert.ok(!seen.has(key), `${label} repeats “${value}”`)
    seen.add(key)
  }
}

test('the full deck and both question sets retain distinct, stable progress IDs', () => {
  for (const [items, prefix, size] of [
    [cards, 'c', 35],
    [questions, 'q', 30],
    [scenarios, 's', 12],
  ] as const) {
    const ids = Array.from({ length: size }, (_, i) => prefix + String(i + 1).padStart(2, '0'))
    assert.deepEqual(items.map((item) => item.id).sort(), ids)
  }
  assert.equal(new Set(all.map((item) => item.id)).size, all.length)
})

test('each original vocabulary term has a definition and a separate recall cue', () => {
  const vocabulary = {
    sterile: [
      'Sterile',
      'Contaminated',
      'Aseptic technique',
      'Sterile field',
      'Sterilization',
      'Autoclave',
      'Disinfect',
      'Standard precautions',
      'Sharps',
    ],
    tools: [
      'Scalpel',
      'Forceps',
      'Hemostat',
      'Retractor',
      'Needle holder',
      'Mayo scissors',
      'Metzenbaum scissors',
      'Yankauer',
      'Cautery',
      'Suture',
    ],
    surgery: [
      'Preoperative',
      'Intraoperative',
      'Postoperative',
      'Incision',
      'Hemostasis',
      'Time-out',
      'Count',
      'Specimen',
    ],
    safety: [
      'Anesthesia',
      'General anesthesia',
      'Local anesthesia',
      'Regional anesthesia',
      'Allergy',
      'Supine',
      'Prone',
      'Lateral',
    ],
  }
  for (const [topic, terms] of Object.entries(vocabulary)) {
    const actual = cards.filter((card) => card.topic === topic).map((card) => card.term)
    assert.deepEqual(actual.sort(), terms.sort(), topic)
  }
  uniqueText(
    cards.flatMap((card) => [card.term, card.meaning, card.cue]),
    'Flashcards',
  )
})

test('each six-question set covers all three levels and each core topic has three extra scenarios', () => {
  for (const topic of [...topics, 'mixed']) {
    const set = questions.filter((question) => question.topic === topic)
    assert.equal(set.length, 6, topic)
    assert.deepEqual(
      new Set(set.map((question) => question.level)),
      new Set(['Learn', 'Apply', 'Prepare']),
      topic,
    )
  }
  for (const topic of topics) {
    const extra = scenarios.filter((question) => question.topic === topic)
    assert.equal(extra.length, 3, topic)
    assert.ok(
      extra.every((question) => question.level === 'Prepare'),
      topic,
    )
  }
})

test('every question has a unique prompt, four choices, an in-range key and an explanation', () => {
  uniqueText(
    bank.map((question) => question.prompt),
    'Question prompts',
  )
  for (const { id, options, answer, why } of bank) {
    assert.equal(options.length, 4, id)
    uniqueText(options, id)
    assert.ok(Number.isInteger(answer) && answer >= 0 && answer < options.length, id)
    assert.ok(why.trim() && normalize(why) !== normalize(options[answer]), id)
  }
})

test('reordering answer options must preserve the keyed response for each question', () => {
  // Independent of display order. A changed correct response warrants a content review.
  const keyed = {
    q01: 'The front from mid-chest to field level',
    q02: 'The drape hanging below the table edge',
    q03: 'In front of your chest, in view',
    q04: 'Moisture has compromised the barrier',
    q05: 'Limiting droplets released by the wearer',
    q06: 'Aseptic technique',
    q07: 'Make an incision',
    q08: 'Retractor',
    q09: 'Thumb forceps',
    q10: 'Needle holder',
    q11: 'Curved Mayo scissors',
    q12: 'Remove fluid by suction',
    q13: 'Drug-induced unconsciousness',
    q14: 'Local anesthesia',
    q15: 'Regional anesthesia',
    q16: 'Full name and date of birth',
    q17: 'Share and verify the allergy with the anesthesia team',
    q18: 'On the back, face up',
    q19: 'Before surgery',
    q20: 'Intraoperative care',
    q21: 'Postoperative',
    q22: 'Specimen name, source and side',
    q23: 'Bring the wound edges together',
    q24: 'Alert the surgeon and recount per protocol',
    q25: 'Use heat to control bleeding',
    q26: 'Announce it and use the agreed neutral zone',
    q27: 'Perform hand hygiene now',
    q28: 'As potentially infectious',
    q29: 'A puncture-resistant sharps container',
    q30: 'Anyone who notices the mismatch',
    s01: 'The pack was exposed to the sterilization process.',
    s02: 'Exposure matters, but there is no universal cutoff.',
    s03: 'Group routine supply requests into fewer trips.',
    s04: 'Bookwalter',
    s05: 'Frazier',
    s06: '4-0',
    s07: 'The scrub tech confirms the repeat-back.',
    s08: 'The pulse oximeter is on and working.',
    s09: 'Equipment problems needing follow-up',
    s10: 'Clean-contaminated',
    s11: 'Delayed primary closure',
    s12: 'Dehiscence',
  }
  assert.deepEqual(Object.fromEntries(bank.map((q) => [q.id, q.options[q.answer]])), keyed)
})

test('every source is a well-formed HTTPS link without embedded credentials', () => {
  for (const { id, source } of all) {
    const url = new URL(source)
    assert.equal(url.protocol, 'https:', id)
    assert.ok(url.hostname.includes('.') && url.pathname.length > 1, id)
    assert.ok(!url.username && !url.password && !/\s/.test(source), id)
  }
})
