import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChartNoAxesColumn,
  ChevronRight,
  Clock,
  CloudCheck,
  ExternalLink,
  House,
  Layers,
  Moon,
  Scissors,
  Settings2,
  ShieldCheck,
  Sprout,
  Stethoscope,
  Sun,
  SunMedium,
  X,
  Shuffle,
  HeartPulse,
} from 'lucide-react'
import {
  answer,
  advance,
  bank,
  commitExam,
  selectOption,
  blank,
  cards,
  expire,
  learned,
  newRound,
  questions,
  quickIds,
  restore,
  scenarios,
  storageKey,
  titles,
  topicKeys,
  topics,
  weak,
  type Mode,
  type Progress,
  type Round,
} from './study'
import type { Topic } from './content/types'
import { Art } from './Art'
import { StudySession, Results } from './Session'

type Page = 'home' | 'progress' | 'session'
type Panel = Mode | 'settings' | 'replace' | 'reset' | null
const icons = {
  sterile: ShieldCheck,
  tools: Scissors,
  safety: HeartPulse,
  surgery: Stethoscope,
  mixed: Shuffle,
}
const modes = Object.keys(titles) as Mode[]
const notes = {
  cards: 'Learn 35 key terms',
  quiz: '6 questions per round',
  review: 'Revisit tricky items',
  exam: 'Try a longer session',
}
const pickIds = (items: { id: string }[]) => items.map((i) => i.id)
const standalone = location.protocol === 'file:'
const prepLink = 'https://www.nbstsa.org/cst-prepare-for-exam'

function initial() {
  try {
    return { p: expire(restore(localStorage.getItem(storageKey))), error: false }
  } catch {
    return { p: blank(), error: true }
  }
}

function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="panel-title"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="panel">
        <div className="row">
          <h2 id="panel-title">{title}</h2>
          <button aria-label="Close" className="icon" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

function TopicList({
  p,
  flash,
  select,
}: {
  p: Progress
  flash: boolean
  select: (topic: Topic) => void
}) {
  return (
    <div className="topicList">
      {topicKeys
        .filter((topic) => !flash || topic !== 'mixed')
        .map((topic) => {
          const Icon = icons[topic]
          const pool = (flash ? cards : questions).filter((i) => i.topic === topic)
          const count = learned(p, pool)
          return (
            <button key={topic} className="listItem" onClick={() => select(topic)}>
              <span className={'symbol ' + topic}>
                <Icon size={21} />
              </span>
              <span className="grow">{topics[topic]}</span>
              <span className="minor">
                {count
                  ? count + ' / ' + pool.length + (flash ? ' learned' : ' correct')
                  : pool.length + (flash ? ' cards' : ' questions')}
              </span>
              <ChevronRight size={18} />
            </button>
          )
        })}
    </div>
  )
}

function ProgressPage({ p, review }: { p: Progress; review: () => void }) {
  const seen = Object.entries(p.records).filter(([id]) => !id.startsWith('c'))
  const completed = seen.reduce((n, [, v]) => n + v.attempts, 0)
  const correct = seen.reduce((n, [, v]) => n + v.hits, 0)
  const count = weak(p, cards).length + weak(p, bank).length
  return (
    <div className="narrow progressPage">
      <h1>Your progress</h1>
      <p>Saved on this device. Exam scores appear when the session ends.</p>
      <div className="stats">
        <div>
          <strong>
            {learned(p, cards)}
            <small> / 35</small>
          </strong>
          Cards learned
        </div>
        <div>
          <strong>{completed}</strong>Answers given
        </div>
        <div>
          <strong>{completed ? Math.round((100 * correct) / completed) + '%' : '—'}</strong>Accuracy
        </div>
      </div>
      {count > 0 && (
        <button className="action" onClick={review}>
          Review {count} {count === 1 ? 'item' : 'items'} <ArrowRight />
        </button>
      )}
      <h2>By topic</h2>
      <p>Questions answered correctly on your last try, including exam scenarios.</p>
      <section className="surface">
        {topicKeys.map((topic) => {
          const group = bank.filter((q) => q.topic === topic)
          const n = learned(p, group)
          return (
            <div key={topic} className="topicStat">
              <div className="row">
                <b>{topics[topic]}</b>
                <span>
                  {n} / {group.length}
                </span>
              </div>
              <progress value={n} max={group.length} aria-label={topics[topic]} />
            </div>
          )
        })}
      </section>
      <h2>Recent sessions</h2>
      <section className="surface">
        {p.sessions.length === 0 ? (
          <p>Your first completed round will appear here.</p>
        ) : (
          p.sessions.map((s, i) => (
            <div className="row history" key={s.at + '-' + i}>
              <span>
                <b>{s.title}</b>
                <small>
                  {new Date(s.at).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </small>
              </span>
              <span>
                {s.score} / {s.total} {s.mode === 'cards' ? 'learned' : 'correct'}
              </span>
            </div>
          ))
        )}
      </section>
    </div>
  )
}

function App() {
  const [start] = useState(initial)
  const [p, set] = useState(start.p)
  const [error, setError] = useState(start.error)
  const [page, setPage] = useState<Page>('home')
  const [panel, show] = useState<Panel>(null)
  const [pending, queue] = useState<Round | null>(null)
  const [flash, chooseFlash] = useState(false)
  const [timed, setTimed] = useState(false)
  const [size, setSize] = useState(12)
  const [now, clock] = useState(Date.now)
  const [offline, setOffline] = useState<'loading' | 'ready' | 'failed'>('loading')
  const r = p.round
  const active = r && !r.done
  const missed = weak(p, bank)
  const later = weak(p, cards)
  const dark = p.theme === 'dark'
  const running = active && !!r.deadline
  const deadline = running ? r.deadline : null
  const session = page === 'session' && !!r
  const go = (next: Page) => {
    show(null)
    setPage(next)
  }
  useEffect(() => {
    if (error) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(p))
    } catch {
      setError(true)
    }
  }, [p, error])
  useEffect(() => {
    function synchronize(event: StorageEvent) {
      if (
        event.key !== storageKey ||
        event.newValue === null ||
        event.newValue !== localStorage.getItem(storageKey)
      )
        return
      try {
        const newer = expire(restore(event.newValue))
        set(newer)
        if (!newer.round) setPage((page) => (page === 'session' ? 'home' : page))
        show(null)
      } catch {
        setError(true)
      }
    }
    window.addEventListener('storage', synchronize)
    return () => window.removeEventListener('storage', synchronize)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = p.theme
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', dark ? '#122720' : '#fbfaf6')
  }, [p.theme, dark])
  useEffect(() => {
    if (standalone) {
      setOffline('ready')
      return
    }
    if (!('serviceWorker' in navigator) || !import.meta.env.PROD) {
      setOffline('failed')
      return
    }
    const fail = () => setOffline('failed')
    window.addEventListener('offline-failed', fail)
    navigator.serviceWorker.ready.then(() => setOffline('ready')).catch(fail)
    return () => window.removeEventListener('offline-failed', fail)
  }, [])
  useEffect(() => {
    if (!deadline) return
    const tick = () => {
      const time = Date.now()
      clock(time)
      if (time >= deadline) set((prev) => expire(prev, time))
    }
    tick()
    const timer = window.setInterval(tick, 500)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [deadline])
  useEffect(() => {
    window.scrollTo(0, 0)
    document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true })
  }, [page, session ? r.index : null, session ? r.done : null])
  function launch(round: Round) {
    const time = Date.now()
    clock(time)
    set((prev) => ({
      ...commitExam(prev),
      round: round.deadline ? { ...round, deadline: time + round.ids.length * 60000 } : round,
    }))
    queue(null)
    go('session')
  }
  function begin(round: Round) {
    if (active && (r.index > 0 || r.answers.length || r.deadline || r.picked != null)) {
      queue(round)
      show('replace')
    } else launch(round)
  }
  function quick(topic?: Topic) {
    begin(newRound('quiz', topic ? topics[topic] : 'Quick quiz', quickIds(p, topic)))
  }
  function deck(topic?: Topic) {
    begin(
      newRound(
        'cards',
        topic ? topics[topic] + ' cards' : 'All flashcards',
        pickIds(cards.filter((c) => !topic || topic === c.topic)),
      ),
    )
  }
  function replay(round: Round) {
    if (round.mode === 'quiz' && round.title === 'Quick quiz') return quick()
    begin(newRound(round.mode, round.title, round.ids, !!round.deadline))
  }
  function review(ids: string[], isDeck = false) {
    begin(newRound(isDeck ? 'cards' : 'review', isDeck ? 'Card review' : 'Question review', ids))
  }
  const toggle = () => set((prev) => ({ ...prev, theme: dark ? 'light' : 'dark' }))
  const close = () => show(null)
  const resume = () => {
    set((prev) => expire(prev))
    go('session')
  }
  const nav = (
    <nav aria-label="Main">
      <button onClick={() => go('home')} aria-current={page === 'home' ? 'page' : undefined}>
        <House />
        Home
      </button>
      <button onClick={() => go('progress')} aria-current={page === 'progress' ? 'page' : undefined}>
        <ChartNoAxesColumn />
        Progress
      </button>
    </nav>
  )
  return (
    <>
      <header>
        <div className="wrap bar">
          {session ? (
            <button
              className="textBtn"
              onClick={() => {
                if (r.done) set((prev) => ({ ...prev, round: null }))
                go('home')
              }}
            >
              <ArrowLeft />
              {r.done ? 'Home' : 'Save & exit'}
            </button>
          ) : (
            <button className="brand" onClick={() => go('home')}>
              <img src="/fox.svg" alt="" width="43" height="43" /> Study Buddy
            </button>
          )}
          {!session && nav}
          <div className="options">
            <button
              className="icon"
              onClick={toggle}
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <button className="icon" onClick={() => show('settings')} aria-label="Settings">
              <Settings2 />
            </button>
          </div>
        </div>
      </header>
      <main tabIndex={-1} className={'wrap ' + (session ? 'inSession' : '')}>
        {error && (
          <div className="notice" role="alert">
            Your browser couldn’t load or save progress. This session will only last while the page stays
            open.
          </div>
        )}
        {page === 'home' && (
          <>
            <section className="hero">
              <div className="forest" aria-hidden="true" />
              <div className="intro">
                <div className="eyebrow">
                  <SunMedium size={20} /> CST exam prep
                </div>
                <h1>
                  Hi, Hudson!
                  <svg viewBox="0 0 42 44" fill="none" aria-hidden="true">
                    <path
                      d="m7 17 4-13M17 24 31 11M23 34l14-2"
                      stroke="currentColor"
                      strokeWidth="4.4"
                      strokeLinecap="round"
                    />
                  </svg>
                </h1>
                <p>
                  {active
                    ? titles[r.mode] + ' · ' + (r.index + 1) + ' of ' + r.ids.length
                    : r?.done
                      ? 'Your latest results are ready when you are.'
                      : 'Warm up with six questions at your own pace.'}
                </p>
                <button className="action" onClick={() => (r ? resume() : quick())}>
                  {active ? 'Resume session' : r?.done ? 'See results' : 'Start quick quiz'}{' '}
                  <ArrowRight />
                </button>
              </div>
            </section>
            <section className="modes">
              <h2>Study modes</h2>
              <div className="grid">
                {modes.map((mode) => (
                  <button className={'mode ' + mode} key={mode} onClick={() => show(mode)}>
                    <Art mode={mode} />
                    <ArrowUpRight className="launch" />
                    <b>{titles[mode]}</b>
                    <span>
                      {mode === 'review' && missed.length + later.length
                        ? missed.length + later.length + ' to revisit'
                        : notes[mode]}
                    </span>
                  </button>
                ))}
              </div>
            </section>
            <section className="topics">
              <div className="row">
                <h2>Study by topic</h2>
                <div className="segment" aria-label="Choose topic activity" role="group">
                  <button aria-pressed={!flash} onClick={() => chooseFlash(false)}>
                    Quizzes
                  </button>
                  <button aria-pressed={flash} onClick={() => chooseFlash(true)}>
                    Flashcards
                  </button>
                </div>
              </div>
              <TopicList p={p} flash={flash} select={flash ? deck : quick} />
            </section>
          </>
        )}
        {page === 'progress' && <ProgressPage p={p} review={() => show('review')} />}
        {session &&
          (r.done ? (
            <Results
              round={r}
              home={() => {
                set((prev) => ({ ...prev, round: null }))
                go('home')
              }}
              replay={() => replay(r)}
              retry={review}
            />
          ) : (
            <StudySession
              round={r}
              now={now}
              key={r.index}
              pick={(v) => set((prev) => selectOption(prev, r.index, v))}
              choose={(v) => set((prev) => answer(prev, r.index, v))}
              next={() => set((prev) => advance(prev, r.index))}
            />
          ))}
        {!session && (
          <footer>
            Independent CST study aid <span>·</span>{' '}
            <button onClick={() => show('settings')}>About & sources</button>
          </footer>
        )}
      </main>
      {panel && (
        <Modal
          key={panel}
          title={
            panel === 'settings'
              ? 'Settings & help'
              : panel === 'reset'
                ? 'Clear your progress?'
                : panel === 'replace'
                  ? 'Start a new session?'
                  : titles[panel]
          }
          close={close}
        >
          {panel === 'settings' && (
            <>
              <button className="listItem" onClick={toggle}>
                <Moon />
                <span className="grow">Dark mode</span>
                <b>{dark ? 'On' : 'Off'}</b>
              </button>
              <h3>
                <CloudCheck />{' '}
                {offline === 'ready'
                  ? 'Ready offline'
                  : offline === 'failed'
                    ? 'Online mode'
                    : 'Preparing offline access'}
              </h3>
              {standalone ? (
                <p>
                  This review copy opens directly on your computer. Your progress here stays separate
                  from the hosted app.
                </p>
              ) : (
                <p>
                  On iPhone, open in Safari and choose Share → Add to Home Screen. Open the installed app
                  online once before studying offline.
                </p>
              )}
              <h3>
                <Sprout /> About this study set
              </h3>
              <p>
                35 terms, 30 core questions and 12 extra scenarios. This independent set focuses on
                perioperative care. It isn’t a full CST exam or a prediction of your score.
              </p>
              <p>
                Each item links to a reference. These links need internet access. The study set hasn’t
                been signed off by a clinician. Follow your facility’s policies for clinical work.
              </p>
              <a className="textBtn" href={prepLink} target="_blank" rel="noreferrer">
                Official CST preparation guide <ExternalLink />
              </a>
              <hr />
              <p>
                Progress stays in this browser or installed app. It won’t sync across devices. Clearing
                site data removes it.
              </p>
              <button className="textBtn danger" onClick={() => show('reset')}>
                Clear study progress
              </button>
            </>
          )}
          {panel === 'reset' && (
            <>
              <p>
                This removes your saved round, scores, card ratings and review list on this device. It
                can’t be undone.
              </p>
              <button
                className="action destructive full"
                onClick={() => {
                  set({ ...blank(), theme: p.theme })
                  setError(false)
                  go('home')
                }}
              >
                Clear progress
              </button>
              <button className="secondary full" onClick={close}>
                Cancel
              </button>
            </>
          )}
          {panel === 'replace' && pending && (
            <>
              <p>
                Your submitted answers will still count. The new session will replace your place in the
                current one.
              </p>
              <button className="action full" onClick={() => launch(pending)}>
                Start new session
              </button>
              <button className="secondary full" onClick={resume}>
                Resume current session
              </button>
            </>
          )}
          {(panel === 'cards' || panel === 'quiz') && (
            <>
              <p>
                {panel === 'cards'
                  ? 'Turn a card over, then choose whether to revisit it.'
                  : 'Choose a topic or get a mix. Check the explanation after each answer.'}
              </p>
              <button className="action full" onClick={() => (panel === 'cards' ? deck() : quick())}>
                {panel === 'cards' ? 'All 35 flashcards' : 'Mix 6 questions'} <ArrowRight />
              </button>
              <h3>Choose a topic</h3>
              <TopicList flash={panel === 'cards'} select={panel === 'cards' ? deck : quick} p={p} />
            </>
          )}
          {panel === 'review' && (
            <>
              <p>
                {missed.length + later.length
                  ? 'Your latest answer counts. A correct answer or a card you know comes off the list.'
                  : 'Missed questions and cards you mark “Study again” will appear here.'}
              </p>
              {!!missed.length && (
                <button className="action full" onClick={() => review(missed)}>
                  Review questions ({missed.length}) <ArrowRight />
                </button>
              )}
              {!!later.length && (
                <button className="secondary full" onClick={() => review(later, true)}>
                  Review cards ({later.length}) <Layers />
                </button>
              )}
              {!later.length && !missed.length && (
                <button className="action full" onClick={() => quick()}>
                  Start quick quiz <ArrowRight />
                </button>
              )}
            </>
          )}
          {panel === 'exam' && (
            <>
              <p>Choose a practice set. You’ll see your score and explanations at the end.</p>
              <div className="examOptions">
                {[
                  [12, 'New scenarios'],
                  [30, 'Core questions'],
                  [42, 'Full study set'],
                ].map(([n, title]) => (
                  <button
                    aria-pressed={size === n}
                    key={n}
                    className="listItem"
                    onClick={() => setSize(Number(n))}
                  >
                    <span className="grow">{title}</span>
                    <span className="minor">{n} questions</span>
                  </button>
                ))}
              </div>
              <label className="listItem">
                <Clock />
                <span className="grow">Set a {size}-minute timer</span>
                <input type="checkbox" checked={timed} onChange={(e) => setTimed(e.target.checked)} />
              </label>
              <p className="small">
                {timed
                  ? 'The timer keeps running if you leave. Your selected answer counts when time runs out. Unanswered questions count as misses.'
                  : 'No time limit. Save your place and come back anytime.'}
              </p>
              <button
                className="action full"
                onClick={() =>
                  begin(
                    newRound(
                      'exam',
                      'Practice exam',
                      pickIds(size === 12 ? scenarios : size === 30 ? questions : bank),
                      timed,
                    ),
                  )
                }
              >
                Start practice exam <ArrowRight />
              </button>
            </>
          )}
        </Modal>
      )}
    </>
  )
}
export default App
