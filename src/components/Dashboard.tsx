import type { CSSProperties } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CalendarDays,
  Crosshair,
  Flame,
  Layers3,
  Pencil,
  Plus,
  Sparkles,
  Target,
  TimerReset,
} from 'lucide-react'
import { formatRange, formatShortDate } from '../lib/date'
import {
  formatDuration,
  formatHoursNumber,
  formatPercent,
  getDayLabel,
  getRecentSessions,
  type DashboardMetrics,
  type ExamCountdown,
  type SmartAlert,
} from '../lib/metrics'
import { subjectColor, subjectInitials } from '../lib/subjects'
import type { StudySession } from '../lib/types'
import { ConfidenceMeter } from './Confidence'
import { StudyTrail } from './StudyTrail'

interface DashboardProps {
  sessions: StudySession[]
  metrics: DashboardMetrics
  exam: ExamCountdown | null
  onAddSession: () => void
  onEditGoal: () => void
  onViewRecords: () => void
  onViewCoach: () => void
  onLoadDemo: () => void
}

function AlertGlyph({ alert }: { alert: SmartAlert }) {
  if (alert.kind === 'inactivity') return <CalendarClock size={17} />
  if (alert.kind === 'goal') return <Target size={17} />
  if (alert.kind === 'weak') return <Crosshair size={17} />
  return <Sparkles size={17} />
}

function GoalPanel({
  metrics,
  exam,
  onEditGoal,
}: {
  metrics: DashboardMetrics
  exam: ExamCountdown | null
  onEditGoal: () => void
}) {
  const percentLabel = formatPercent(metrics.percent)
  const filledPercent = metrics.percent > 0 ? Math.max(metrics.percent, 2) : 0
  const remainingUnit = metrics.remainingHours === 1 ? 'hour' : 'hours'

  return (
    <section className="goal-card">
      <div className="goal-card__head">
        <div>
          <p className="card-kicker card-kicker--light">Weekly target</p>
          <h2>Study goal</h2>
        </div>
        <button
          type="button"
          className="goal-edit"
          onClick={onEditGoal}
          aria-label="Edit weekly goal"
        >
          <Pencil size={13} aria-hidden="true" />
          Edit
        </button>
      </div>

      <div className="goal-card__dial">
        <svg
          className="goal-dial"
          viewBox="0 0 120 120"
          focusable="false"
          aria-hidden="true"
        >
          <circle className="goal-dial__halo" cx="60" cy="60" r="56" />
          <circle
            className="goal-dial__orbit"
            cx="60"
            cy="60"
            r="42"
            pathLength="100"
          />
          <circle
            className="goal-dial__track"
            cx="60"
            cy="60"
            r="51"
            pathLength="100"
          />
          <circle
            className="goal-dial__progress"
            cx="60"
            cy="60"
            r="51"
            pathLength="100"
            strokeDasharray={`${filledPercent} ${100 - filledPercent}`}
          />
          <circle className="goal-dial__sun" cx="60" cy="9" r="4.2" />
        </svg>
        <div className="goal-dial__readout">
          <span className="goal-card__percent">{percentLabel}</span>
          <span className="goal-dial__caption">
            {metrics.achieved ? 'target cleared' : 'of weekly target'}
          </span>
        </div>
      </div>

      <div className="goal-card__readout">
        {metrics.achieved ? (
          <div className="goal-card__achieved">
            <span className="goal-card__check" aria-hidden="true">
              ✓
            </span>
            <div>
              <strong>Goal cleared</strong>
              <span>
                {formatDuration(metrics.overMinutes)} over your{' '}
                {metrics.goalHours}h target
              </span>
            </div>
          </div>
        ) : (
          <div className="goal-card__remaining">
            <strong>{metrics.remainingHoursLabel}</strong>
            <span>{remainingUnit} to go</span>
          </div>
        )}
      </div>

      <div
        className="progress-track"
        role="progressbar"
        aria-label="Weekly study goal progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(metrics.percent)}
        aria-valuetext={`${metrics.totalDurationLabel} of ${
          metrics.goalHours
        } hours, ${percentLabel}`}
      >
        <span
          className={`progress-fill ${metrics.achieved ? 'is-complete' : ''}`}
          style={{ width: `${filledPercent}%` }}
        />
      </div>

      <div className="goal-card__facts">
        <span>
          <strong>{metrics.totalDurationLabel}</strong> logged
        </span>
        <span>
          <strong>{metrics.goalHours}h</strong> target
        </span>
      </div>

      {exam ? (
        <div className="goal-exam">
          <CalendarClock size={16} aria-hidden="true" />
          <div>
            <span>{exam.label}</span>
            <strong>
              {exam.days === 0
                ? 'Today'
                : `${exam.days} ${exam.days === 1 ? 'day' : 'days'} to go`}
            </strong>
          </div>
        </div>
      ) : (
        <button type="button" className="goal-exam goal-exam--empty" onClick={onEditGoal}>
          <CalendarClock size={16} aria-hidden="true" />
          <span>Add an exam countdown</span>
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      )}
    </section>
  )
}

function WeakestPanel({
  metrics,
  onViewCoach,
}: {
  metrics: DashboardMetrics
  onViewCoach: () => void
}) {
  const weakest = metrics.weakest

  return (
    <section className="weak-card">
      <div className="weak-card__head">
        <div>
          <p className="card-kicker">Lowest confidence</p>
          <h2>Worth a revisit</h2>
        </div>
        <span className="weak-card__icon" aria-hidden="true">
          <Crosshair size={19} />
        </span>
      </div>

      {weakest ? (
        <>
          <h3>{weakest.subject}</h3>
          <p className="weak-card__topic">
            {weakest.topic || 'General revision'} ·{' '}
            {getDayLabel(weakest.date, metrics.today)}
          </p>

          <div className="weak-card__row">
            <div className="weak-card__score">
              <span>
                <strong>{weakest.confidence}</strong>/5
              </span>
              <ConfidenceMeter value={weakest.confidence} />
            </div>
            <button type="button" className="weak-card__cta" onClick={onViewCoach}>
              Revision plan <ArrowUpRight size={14} />
            </button>
          </div>
          <p className="weak-card__foot">
            Average {weakest.averageConfidence.toFixed(1)}/5 across{' '}
            {weakest.sessionCount}{' '}
            {weakest.sessionCount === 1 ? 'session' : 'sessions'}
          </p>
        </>
      ) : (
        <div className="weak-card__empty">
          <p>No confidence signal yet.</p>
          <span>Log a session and your weakest subject will appear here.</span>
          <button type="button" className="weak-card__cta" onClick={onViewCoach}>
            Meet your coach <ArrowUpRight size={14} />
          </button>
        </div>
      )}
    </section>
  )
}

function AlertsPanel({
  metrics,
  onViewCoach,
}: {
  metrics: DashboardMetrics
  onViewCoach: () => void
}) {
  return (
    <section className="panel alerts-panel" aria-live="polite">
      <div className="panel-head">
        <div>
          <p className="card-kicker">Smart alerts</p>
          <h2>
            Worth a look
            <span className="count-pill" aria-label={`${metrics.alerts.length} alerts`}>
              {metrics.alerts.length}
            </span>
          </h2>
        </div>
        <span className="live-pill">
          <span className="status-dot" /> Live
        </span>
      </div>

      <div className="alert-list">
        {metrics.alerts.map((alert) => (
          <article className={`alert alert--${alert.tone}`} key={alert.id}>
            <span className="alert__icon" aria-hidden="true">
              <AlertGlyph alert={alert} />
            </span>
            <div className="alert__content">
              <p className="alert__title">{alert.title}</p>
              <p>{alert.message}</p>
            </div>
          </article>
        ))}
      </div>

      <button type="button" className="link-button" onClick={onViewCoach}>
        Open full analysis <ArrowRight size={14} aria-hidden="true" />
      </button>
    </section>
  )
}

function SubjectChart({
  metrics,
  onAddSession,
}: {
  metrics: DashboardMetrics
  onAddSession: () => void
}) {
  const subjects = metrics.subjectBreakdown
  const maxMinutes = Math.max(...subjects.map((subject) => subject.minutes), 1)

  return (
    <section className="panel chart-panel">
      <div className="panel-head">
        <div>
          <p className="card-kicker">Last 7 days</p>
          <h2>Where the hours went</h2>
        </div>
        <span className="panel-head__total">
          {metrics.totalDurationLabel}
          <small>logged</small>
        </span>
      </div>

      {subjects.length > 0 ? (
        <>
          <div className="subject-stack" aria-hidden="true">
            {subjects.map((subject) => (
              <span
                key={subject.key}
                style={{
                  width: `${Math.max(subject.share * 100, 3)}%`,
                  backgroundColor: subject.color,
                }}
              />
            ))}
          </div>
          <div className="subject-chart" role="list">
            {subjects.map((subject) => (
              <div className="subject-row" key={subject.key} role="listitem">
                <div className="subject-row__label">
                  <span
                    className="subject-row__avatar"
                    style={{ backgroundColor: subject.color }}
                    aria-hidden="true"
                  >
                    {subjectInitials(subject.name)}
                  </span>
                  <span className="subject-row__name">
                    <strong>{subject.name}</strong>
                    <small>
                      {subject.sessions}{' '}
                      {subject.sessions === 1 ? 'session' : 'sessions'}
                    </small>
                  </span>
                </div>
                <div className="subject-row__track" aria-hidden="true">
                  <span
                    className="subject-row__bar"
                    style={
                      {
                        '--bar-color': subject.color,
                        '--bar-width': `${Math.max(
                          4,
                          (subject.minutes / maxMinutes) * 100,
                        )}%`,
                      } as CSSProperties
                    }
                  />
                </div>
                <div className="subject-row__value">
                  <strong>{formatDuration(subject.minutes)}</strong>
                  <small>{Math.round(subject.share * 100)}%</small>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="empty-state empty-state--compact">
          <Layers3 size={23} aria-hidden="true" />
          <h3>No subject data yet</h3>
          <p>Log your first session and the chart will fill in.</p>
          <button type="button" className="btn btn--primary btn--small" onClick={onAddSession}>
            <Plus size={14} /> Log a session
          </button>
        </div>
      )}
    </section>
  )
}

function RecentPanel({
  sessions,
  metrics,
  onViewRecords,
  onAddSession,
}: {
  sessions: StudySession[]
  metrics: DashboardMetrics
  onViewRecords: () => void
  onAddSession: () => void
}) {
  const recent = getRecentSessions(sessions, 4)

  return (
    <section className="panel recent-panel">
      <div className="panel-head">
        <div>
          <p className="card-kicker">Saved history</p>
          <h2>Recent sessions</h2>
        </div>
        <button type="button" className="link-button" onClick={onViewRecords}>
          View all <ArrowUpRight size={14} aria-hidden="true" />
        </button>
      </div>

      {recent.length > 0 ? (
        <div className="recent-list">
          {recent.map((session, index) => (
            <article className="recent-row" key={session.id}>
              <span className="recent-row__index" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span
                className="recent-row__avatar"
                style={{ backgroundColor: subjectColor(session.subject) }}
                aria-hidden="true"
              >
                {subjectInitials(session.subject)}
              </span>
              <div className="recent-row__subject">
                <strong>{session.subject}</strong>
                <span>{session.topic || 'Study session'}</span>
              </div>
              <div className="recent-row__date">
                <strong>{getDayLabel(session.date, metrics.today)}</strong>
                <span>{formatShortDate(session.date)}</span>
              </div>
              <div className="recent-row__duration">
                <TimerReset size={14} aria-hidden="true" />
                {formatDuration(session.minutes)}
              </div>
              <ConfidenceMeter value={session.confidence} showLabel />
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state empty-state--compact">
          <Flame size={23} aria-hidden="true" />
          <h3>Your log is empty</h3>
          <p>Start with one honest 25-minute session. Future you will thank you.</p>
          <button type="button" className="btn btn--primary btn--small" onClick={onAddSession}>
            <Plus size={14} /> Add first session
          </button>
        </div>
      )}
    </section>
  )
}

export function Dashboard({
  sessions,
  metrics,
  exam,
  onAddSession,
  onEditGoal,
  onViewRecords,
  onViewCoach,
  onLoadDemo,
}: DashboardProps) {
  const hasData = sessions.length > 0
  const sessionWord = metrics.weekSessionCount === 1 ? 'session' : 'sessions'
  const subjectWord = metrics.weekSubjectCount === 1 ? 'subject' : 'subjects'
  const remainingWord = metrics.remainingHours === 1 ? 'hour' : 'hours'

  const summary = hasData
    ? `${metrics.weekSessionCount} ${sessionWord} across ${metrics.weekSubjectCount} ${subjectWord} in the last 7 days. ${
        metrics.achieved
          ? 'Your goal is covered — protect the lead with a light revision session.'
          : `${metrics.remainingHoursLabel} ${remainingWord} left to reach this week's goal.`
      }`
    : 'Nothing on the map yet. Log one small session and this page will start to take shape.'

  return (
    <div className="page page--dashboard">
      <header className="dashboard-hero">
        <div className="dashboard-hero__copy">
          <div className="dashboard-hero__meta">
            <span className="range-pill">
              <CalendarDays size={14} aria-hidden="true" />
              {formatRange(metrics.windowStart, metrics.windowEnd)}
            </span>
            <span className="hero-locale">Local-first · no account</span>
          </div>

          <h1>
            Your week,
            <span className="dashboard-hero__display">mapped.</span>
          </h1>
          <p className="page-heading__sub">{summary}</p>

          <div className="dashboard-hero__actions">
            <button type="button" className="btn btn--primary" onClick={onAddSession}>
              <Plus size={16} aria-hidden="true" /> Log a session
            </button>
            <button type="button" className="btn btn--ghost" onClick={onViewCoach}>
              Open your coach <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>

          <div className="hero-facts" aria-label="Week at a glance">
            <div className="hero-fact">
              <span>Hours logged</span>
              <strong>
                {metrics.totalHoursLabel}
                <small>h</small>
              </strong>
            </div>
            <div className="hero-fact">
              <span>Current streak</span>
              <strong>
                {metrics.streak}
                <small>d</small>
              </strong>
            </div>
            <div className="hero-fact">
              <span>Subjects in play</span>
              <strong>{metrics.weekSubjectCount}</strong>
            </div>
          </div>
        </div>

        <div className="dashboard-hero__instrument">
          <div className="hero-instrument__stamp" aria-hidden="true">
            <span>Solar week</span>
            <span>07 days</span>
          </div>
          <GoalPanel metrics={metrics} exam={exam} onEditGoal={onEditGoal} />
          <p className="hero-instrument__note">
            <span className="status-dot" aria-hidden="true" />
            Your plan is saved in this browser, and nowhere else.
          </p>
        </div>
      </header>

      {!hasData ? (
        <div className="empty-banner">
          <span className="empty-banner__icon" aria-hidden="true">
            <Sparkles size={18} />
          </span>
          <p>
            Want to see every feature in action first? Load a fictional week and
            explore, then start fresh whenever you like.
          </p>
          <button type="button" className="btn btn--ghost btn--small" onClick={onLoadDemo}>
            Load sample week
          </button>
        </div>
      ) : null}

      <div className="hero-grid">
        <section className="panel trail-panel">
          <div className="panel-head">
            <div>
              <p className="card-kicker">Last 7 days</p>
              <h2>Your study trail</h2>
            </div>
            <span className="streak-pill">
              <Flame size={14} aria-hidden="true" />
              {metrics.streak > 0
                ? `${metrics.streak}-day streak`
                : 'Start a streak'}
            </span>
          </div>

          <div className="trail-summary">
            <p className="trail-total">
              <strong>{metrics.totalHoursLabel}</strong>
              <span>hours studied</span>
            </p>
            <p className="trail-summary__copy">
              Each stop is a day. The size of the dot shows how much you studied,
              and its colour follows the subject that got the most time.
            </p>
          </div>

          <StudyTrail
            dailyPoints={metrics.dailyPoints}
            sessions={metrics.weekSessions}
          />

          <div className="trail-foot">
            <span>
              {metrics.bestDay
                ? `Best day: ${getDayLabel(metrics.bestDay.date, metrics.today)} · ${formatDuration(
                    metrics.bestDay.minutes,
                  )}`
                : 'Your first dot starts with one session.'}
            </span>
            <span>
              {formatHoursNumber(metrics.totalHours)}h of {metrics.goalHours}h goal
            </span>
          </div>
        </section>

        <div className="hero-side">
          <WeakestPanel metrics={metrics} onViewCoach={onViewCoach} />
        </div>
      </div>

      <div className="lower-grid">
        <AlertsPanel metrics={metrics} onViewCoach={onViewCoach} />
        <SubjectChart metrics={metrics} onAddSession={onAddSession} />
      </div>

      <RecentPanel
        sessions={sessions}
        metrics={metrics}
        onViewRecords={onViewRecords}
        onAddSession={onAddSession}
      />
    </div>
  )
}
