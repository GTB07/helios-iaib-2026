import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  BrainCircuit,
  CalendarClock,
  Compass,
  Flame,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react'
import {
  answerCoachPrompt,
  answerCoachQuestion,
  COACH_PROMPTS,
  generateCoachInsights,
  type CoachInsight,
} from '../lib/coach'
import { formatRange } from '../lib/date'
import {
  formatDuration,
  formatHoursNumber,
  type DashboardMetrics,
  type ExamCountdown,
} from '../lib/metrics'
import type { StudySession } from '../lib/types'
import { LearningMap } from './LearningMap'

interface CoachProps {
  metrics: DashboardMetrics
  sessions: StudySession[]
  exam: ExamCountdown | null
  onAddSession: (subject?: string) => void
  onViewRecords: () => void
}

interface ChatMessage {
  id: number
  role: 'coach' | 'student'
  text: string
}

function InsightGlyph({ tone }: { tone: CoachInsight['tone'] }) {
  if (tone === 'goal') return <Target size={18} />
  if (tone === 'success') return <ShieldCheck size={18} />
  if (tone === 'pattern') return <Flame size={18} />
  return <BrainCircuit size={18} />
}

function CoachChat({
  metrics,
  sessions,
}: {
  metrics: DashboardMetrics
  sessions: StudySession[]
}) {
  const [asked, setAsked] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const counter = useRef(1)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const opening: ChatMessage[] =
    metrics.weekSessionCount > 0
      ? [
          {
            id: 0,
            role: 'coach',
            text: `You've logged ${metrics.totalDurationLabel} across ${
              metrics.weekSubjectCount
            } ${
              metrics.weekSubjectCount === 1 ? 'subject' : 'subjects'
            } in the last 7 days.`,
          },
          {
            id: -1,
            role: 'coach',
            text: metrics.weakest
              ? `Your lowest confidence is ${metrics.weakest.subject} at ${metrics.weakest.confidence}/5. ${
                  metrics.remainingMinutes > 0
                    ? `You're ${metrics.remainingHoursLabel}h from your weekly goal. Start with a short revision block for it, then log how you feel.`
                    : 'Your goal is already covered. Protect it with a short revision session.'
                }`
              : 'Log a few different subjects and I can point to the one that needs the next revision block.',
          },
        ]
      : [
          {
            id: 0,
            role: 'coach',
            text: 'Nothing on the map yet. Log one session — even 15 minutes — and I will start reading patterns from your own data.',
          },
        ]

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [asked])

  function addExchange(question: string, response: string) {
    const baseId = counter.current
    counter.current += 2
    setAsked((current) => [
      ...current,
      { id: baseId, role: 'student', text: question },
      { id: baseId + 1, role: 'coach', text: response },
    ])
  }

  function ask(promptId: (typeof COACH_PROMPTS)[number]['id'], label: string) {
    addExchange(label, answerCoachPrompt(promptId, metrics, sessions))
  }

  function askTypedQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const question = draft.trim()
    if (!question) return
    addExchange(question, answerCoachQuestion(question, metrics, sessions))
    setDraft('')
    inputRef.current?.focus()
  }

  return (
    <section className="panel coach-chat">
      <div className="coach-chat__head">
        <div className="coach-avatar" aria-hidden="true">
          <Sparkles size={18} />
        </div>
        <div>
          <h2>Your study coach</h2>
          <p>Local, private and built from your own log.</p>
        </div>
        <span className="live-pill">
          <span className="status-dot" /> Ready
        </span>
      </div>

      <div className="chat-stream" ref={scrollRef} aria-live="polite">
        {[...opening, ...asked].map((message) => (
          <div
            className={`chat-message chat-message--${message.role}`}
            key={message.id}
          >
            <span className="chat-message__tag">
              {message.role === 'coach' ? 'Coach' : 'You'}
            </span>
            <p>{message.text}</p>
          </div>
        ))}
      </div>

      <div className="prompt-cloud" aria-label="Suggested questions">
        {COACH_PROMPTS.map((prompt) => (
          <button
            type="button"
            key={prompt.id}
            onClick={() => ask(prompt.id, prompt.label)}
          >
            <Sparkles size={12} aria-hidden="true" />
            {prompt.label}
          </button>
        ))}
      </div>

      <form className="coach-ask" onSubmit={askTypedQuestion}>
        <label className="sr-only" htmlFor="coach-question">
          Ask your study coach
        </label>
        <input
          id="coach-question"
          ref={inputRef}
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Ask about a subject, goal or streak…"
          autoComplete="off"
          enterKeyHint="send"
          maxLength={180}
        />
        <button
          type="submit"
          className="coach-ask__send"
          disabled={!draft.trim()}
          aria-label="Send question to coach"
        >
          <Send size={15} aria-hidden="true" />
        </button>
      </form>

      <p className="console-note">
        <ShieldCheck size={13} aria-hidden="true" />
        This is a transparent rule-based coach. Nothing leaves your browser.
      </p>
    </section>
  )
}

export function Coach({
  metrics,
  sessions,
  exam,
  onAddSession,
  onViewRecords,
}: CoachProps) {
  const insights = generateCoachInsights(metrics, sessions)
  const maxMinutes = Math.max(...metrics.dailyPoints.map((point) => point.minutes), 1)

  return (
    <div className="page page--coach">
      <header className="page-heading">
        <div>
          <span className="range-pill">
            <BrainCircuit size={14} aria-hidden="true" />
            {formatRange(metrics.windowStart, metrics.windowEnd)}
          </span>
          <h1>A coach that reads your log.</h1>
          <p className="page-heading__sub">
            Quiet patterns, honest observations and one sensible next move — all
            from the sessions you have already saved.
          </p>
        </div>
        <div className="page-heading__aside">
          <button type="button" className="btn btn--ghost" onClick={onViewRecords}>
            View raw log <ArrowRight size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => onAddSession()}
          >
            <Plus size={15} aria-hidden="true" /> Log session
          </button>
        </div>
      </header>

      <div className="coach-layout">
        <CoachChat metrics={metrics} sessions={sessions} />

        <aside className="coach-aside">
          <section className="panel coach-week-panel">
            <div className="panel-head">
              <div>
                <p className="card-kicker">This week</p>
                <h2>Your rhythm</h2>
              </div>
              <span className="sync-pill">
                <span className="status-dot" /> Synced
              </span>
            </div>

            <div className="mini-week" aria-label="Daily study minutes for the last 7 days">
              {metrics.dailyPoints.map((point) => (
                <div
                  className={`mini-week__day ${point.isToday ? 'is-today' : ''}`}
                  key={point.date}
                  title={`${point.date}: ${formatDuration(point.minutes)}`}
                >
                  <span className="mini-week__track">
                    <span
                      className="mini-week__bar"
                      style={{
                        height:
                          point.minutes > 0
                            ? `${Math.max(
                                4,
                                (point.minutes / maxMinutes) * 100,
                              )}%`
                            : '0%',
                      }}
                    />
                  </span>
                  <small>{new Date(`${point.date}T12:00:00`).getDate()}</small>
                </div>
              ))}
            </div>

            <div className="coach-stat-grid">
              <section className="coach-stat">
                <span>
                  <Target size={15} aria-hidden="true" /> Goal gap
                </span>
                <strong>
                  {metrics.achieved ? 'Cleared' : `${metrics.remainingHoursLabel}h`}
                </strong>
                <small>
                  {metrics.achieved
                    ? `${formatDuration(metrics.overMinutes)} over`
                    : 'left this week'}
                </small>
              </section>
              <section className="coach-stat">
                <span>
                  <Flame size={15} aria-hidden="true" /> Streak
                </span>
                <strong>
                  {metrics.streak}
                  <small>d</small>
                </strong>
                <small>
                  {metrics.streak > 0 ? 'consecutive study' : 'start today'}
                </small>
              </section>
            </div>

            <p className="coach-week-note">
              {formatHoursNumber(metrics.totalHours)}h of {metrics.goalHours}h
              logged this week.
            </p>
          </section>

          {exam ? (
            <section className="panel exam-panel">
              <CalendarClock size={18} aria-hidden="true" />
              <div>
                <span>Next milestone</span>
                <strong>{exam.label}</strong>
              </div>
              <p>
                <strong>{exam.days}</strong>
                <small>{exam.days === 1 ? 'day' : 'days'}</small>
              </p>
            </section>
          ) : null}
        </aside>
      </div>

      <div className="section-heading learning-map-heading">
        <div>
          <p className="card-kicker">A diagram of your learning</p>
          <h2>Your revision landscape</h2>
        </div>
        <p className="learning-map-heading__hint">
          <Compass size={14} aria-hidden="true" />
          <span>Tap a stop to read the signal behind it.</span>
          <span className="learning-map-heading__hint-swipe">
            Swipe to explore the route.
          </span>
        </p>
      </div>

      <LearningMap
        sessions={sessions}
        metrics={metrics}
        onAddSession={onAddSession}
      />

      <div className="section-heading">
        <div>
          <p className="card-kicker">From your saved sessions</p>
          <h2>What your coach sees</h2>
        </div>
        <Sparkles size={19} aria-hidden="true" />
      </div>

      <div className="insight-grid">
        {insights.map((insight) => (
          <article
            className={`panel insight-card insight-card--${insight.tone}`}
            key={insight.id}
          >
            <span className="insight-card__icon" aria-hidden="true">
              <InsightGlyph tone={insight.tone} />
            </span>
            <p className="card-kicker">{insight.tag}</p>
            <h3>{insight.title}</h3>
            <p>{insight.body}</p>
          </article>
        ))}
      </div>
    </div>
  )
}
