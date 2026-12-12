import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDashed,
  Clock3,
  ExternalLink,
  RefreshCw,
  RotateCcw,
  RotateCw,
  X,
} from 'lucide-react'
import { cardById, isCorrect, quizById, score, titles, topics, type Round } from './study'
import type { Question } from './content/types'

function Reference({ url }: { url: string }) {
  return (
    <a target="_blank" rel="noreferrer" className="source" href={url}>
      Source · {new URL(url).hostname.replace(/^www\./, '')} <ExternalLink size={13} />
    </a>
  )
}
function Explanation({ q }: { q: Question }) {
  return (
    <>
      <p>{q.why}</p>
      <Reference url={q.source} />
    </>
  )
}

function timerText(deadline: number, now: number) {
  const secs = Math.max(0, Math.ceil((deadline - now) / 1000))
  return Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0')
}

function QuestionView({
  r,
  choose,
  next,
  pick,
}: {
  r: Round
  pick: (n: number) => void
  choose: (n: number) => void
  next: () => void
}) {
  const i = r.index
  const q = quizById[r.ids[i]]
  const selection = r.picked ?? null
  const selected = r.answers[i]
  const feedback = selected !== undefined
  const exam = r.mode === 'exam'
  const right = isCorrect(r, i)
  const last = i + 1 === r.ids.length
  const feedbackBox = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (feedback) {
      feedbackBox.current?.focus({ preventScroll: true })
      feedbackBox.current?.scrollIntoView({ block: 'nearest' })
    }
  }, [feedback])
  return (
    <>
      <div className="kicker">
        {topics[q.topic]} <span>·</span> {q.level}
      </div>
      <h1 className="prompt">{q.prompt}</h1>
      <div className="answers" role="group" aria-label="Answer choices">
        {r.choices[i].map((n, idx) => {
          const marker = feedback
            ? n === q.answer
              ? 'correct'
              : n === selected
                ? 'incorrect'
                : ''
            : n === selection
              ? 'picked'
              : ''
          return (
            <button
              key={n}
              disabled={feedback}
              aria-pressed={exam ? n === selection : undefined}
              className={'choice ' + marker}
              onClick={() => (exam ? pick(n) : choose(n))}
            >
              <span className="letter">{String.fromCharCode(65 + idx)}</span>
              <span className="grow">{q.options[n]}</span>
              {marker === 'correct' && <Check aria-label="Correct answer" />}
              {marker === 'incorrect' && <X aria-label="Your answer" />}
              {marker === 'picked' && <CheckCircle2 />}
            </button>
          )
        })}
      </div>
      {exam && (
        <button
          className="action full"
          disabled={selection === null}
          onClick={() => selection !== null && choose(selection)}
        >
          {last ? 'Finish exam' : 'Next question'} <ArrowRight />
        </button>
      )}
      {feedback && (
        <div ref={feedbackBox} tabIndex={-1} className="feedback">
          <div role="status" className={'note ' + (right ? 'positive' : '')}>
            <b>{right ? 'That’s right!' : 'A detail to remember'}</b>
            {!right && (
              <p>
                Correct answer <strong>{q.options[q.answer]}</strong>
              </p>
            )}
            <Explanation q={q} />
          </div>
          <button className="action full" onClick={next}>
            {last ? 'See results' : 'Next question'} <ArrowRight />
          </button>
        </div>
      )}
    </>
  )
}

function CardView({ r, choose }: { r: Round; choose: (n: number) => void }) {
  const card = cardById[r.ids[r.index]]
  const [flipped, flip] = useState(false)
  return (
    <>
      <button
        className={'flashcard ' + (flipped ? 'turned' : '')}
        aria-pressed={flipped}
        onClick={() => flip(!flipped)}
      >
        <span className="kicker">{topics[card.topic]}</span>
        <span className="cardContent" key={String(flipped)}>
          <strong>{card.term}</strong>
          {flipped && (
            <>
              <span>{card.meaning}</span>
              <span className="cue">{card.cue}</span>
            </>
          )}
        </span>
        <span className="turn">
          <RotateCw size={17} />
          {flipped ? 'Show term' : 'Tap to reveal'}
        </span>
      </button>
      {flipped && (
        <>
          <div className="pair">
            <button className="secondary" onClick={() => choose(0)}>
              <RefreshCw />
              Study again
            </button>
            <button className="action" onClick={() => choose(1)}>
              <Check />
              Got it
            </button>
          </div>
          <Reference url={card.source} />
        </>
      )}
    </>
  )
}

type Props = {
  round: Round
  pick: (n: number) => void
  choose: (n: number) => void
  next: () => void
  now: number
}
export function StudySession({ round: r, choose, next, now, pick }: Props) {
  const deck = r.mode === 'cards'
  return (
    <section className="narrow session">
      <div className="row">
        <b>{titles[r.mode]}</b>
        {r.deadline && (
          <span className="time" role="timer">
            <Clock3 size={16} />
            {timerText(r.deadline, now)}
          </span>
        )}
        <span>
          {deck ? 'Card' : 'Question'} {r.index + 1} of {r.ids.length}
        </span>
      </div>
      <progress value={r.index + 1} max={r.ids.length} aria-label="Position in session" />
      {deck ? (
        <CardView r={r} choose={choose} />
      ) : (
        <QuestionView r={r} pick={pick} choose={choose} next={next} />
      )}
    </section>
  )
}

type FinishProps = {
  round: Round
  replay: () => void
  home: () => void
  retry: (ids: string[], deck: boolean) => void
}
export function Results({ round: r, replay, home, retry }: FinishProps) {
  const n = score(r)
  const deck = r.mode === 'cards'
  const misses = r.ids.filter((_, i) => !isCorrect(r, i))
  const text = r.timedOut
    ? 'Time’s up'
    : !misses.length
      ? 'You got them all!'
      : deck
        ? 'Deck complete'
        : 'Round complete'
  return (
    <section className="narrow results">
      <div className="resultTop">
        <img src="/fox.svg" alt="" width="74" height="74" />
        <h1>{text}</h1>
        <p>
          {n} of {r.ids.length} {deck ? 'cards learned' : 'correct'}
        </p>
        {r.timedOut && <p>{r.ids.length - r.answers.length} unanswered. They’re in your review list.</p>}
        {!!misses.length && (
          <button className="action full" onClick={() => retry(misses, deck)}>
            Review {misses.length} {deck ? 'card' : 'question'}
            {misses.length !== 1 ? 's' : ''} <ArrowRight />
          </button>
        )}
        <div className="pair">
          <button className="secondary" onClick={home}>
            Done
          </button>
          <button className={misses.length ? 'secondary' : 'action'} onClick={replay}>
            <RotateCcw />
            {r.title === 'Quick quiz' ? 'New quiz' : 'Try again'}
          </button>
        </div>
      </div>
      <h2>{deck ? 'Your cards' : 'Answer review'}</h2>
      {r.ids.map((id, i) => {
        const correct = isCorrect(r, i)
        const item = quizById[id]
        const card = cardById[id]
        return (
          <details key={id}>
            <summary>
              {correct ? <CheckCircle2 aria-label="Correct" /> : <CircleDashed aria-label="Review" />}
              <span className="grow">{deck ? card.term : item.prompt}</span>
              <ChevronDown />
            </summary>
            <div className="detail">
              {deck ? (
                <>
                  <p>{card.meaning}</p>
                  <p>{card.cue}</p>
                  <Reference url={card.source} />
                </>
              ) : (
                <>
                  {!correct && (
                    <p>
                      Your answer <strong>{item.options[r.answers[i]] ?? 'Unanswered'}</strong>
                    </p>
                  )}
                  <p>
                    Correct answer <strong>{item.options[item.answer]}</strong>
                  </p>
                  <Explanation q={item} />
                </>
              )}
            </div>
          </details>
        )
      })}
      <button className="secondary full" onClick={home}>
        Back home
      </button>
    </section>
  )
}
