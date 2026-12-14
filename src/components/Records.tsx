import { useMemo, useState } from 'react'
import {
  CalendarRange,
  Clock3,
  Database,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react'
import {
  addDaysKey,
  formatLongDate,
  formatShortDate,
  relativeDayLabel,
} from '../lib/date'
import {
  formatDuration,
  getSortedSessions,
  getSubjectNames,
} from '../lib/metrics'
import { subjectColor, subjectInitials } from '../lib/subjects'
import type { StudySession } from '../lib/types'
import { ConfidenceMeter } from './Confidence'

interface RecordsProps {
  sessions: StudySession[]
  today: string
  onEdit: (session: StudySession) => void
  onDelete: (session: StudySession) => void
  onAddSession: () => void
}

type RangePreset = 'all' | '7' | '30' | 'custom'

export function Records({
  sessions,
  today,
  onEdit,
  onDelete,
  onAddSession,
}: RecordsProps) {
  const [query, setQuery] = useState('')
  const [subject, setSubject] = useState('all')
  const [rangePreset, setRangePreset] = useState<RangePreset>('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  const subjects = useMemo(() => getSubjectNames(sessions), [sessions])
  const sorted = useMemo(() => getSortedSessions(sessions), [sessions])
  const totalMinutes = useMemo(
    () => sessions.reduce((sum, session) => sum + session.minutes, 0),
    [sessions],
  )
  const rangeError =
    Boolean(fromDate && toDate) && fromDate > toDate
      ? 'The start date must be on or before the end date.'
      : ''

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return sorted.filter((session) => {
      if (subject !== 'all' && session.subject !== subject) return false
      if (fromDate && session.date < fromDate) return false
      if (toDate && session.date > toDate) return false
      if (normalizedQuery) {
        const haystack = `${session.subject} ${session.topic}`.toLowerCase()
        if (!haystack.includes(normalizedQuery)) return false
      }
      return true
    })
  }, [fromDate, query, sorted, subject, toDate])

  const hasFilters =
    query.trim() !== '' ||
    subject !== 'all' ||
    rangePreset !== 'all' ||
    fromDate !== '' ||
    toDate !== ''

  function applyRange(preset: Exclude<RangePreset, 'custom'>) {
    setRangePreset(preset)
    if (preset === 'all') {
      setFromDate('')
      setToDate('')
      return
    }
    const days = preset === '7' ? 7 : 30
    setFromDate(addDaysKey(today, -(days - 1)))
    setToDate(today)
  }

  function clearFilters() {
    setQuery('')
    setSubject('all')
    setRangePreset('all')
    setFromDate('')
    setToDate('')
  }

  return (
    <div className="page page--records">
      <header className="page-heading">
        <div>
          <span className="range-pill">
            <Database size={14} aria-hidden="true" />
            {sessions.length} saved {sessions.length === 1 ? 'record' : 'records'}
          </span>
          <h1>Your study log.</h1>
          <p className="page-heading__sub">
            Every session, newest first. Search it, filter it, correct it, or
            remove it — the dashboard always follows.
          </p>
        </div>
        <div className="page-heading__aside">
          <span className="heading-stat">
            <Clock3 size={16} aria-hidden="true" />
            <span>
              <strong>{formatDuration(totalMinutes)}</strong>
              <small>all time</small>
            </span>
          </span>
        </div>
      </header>

      <div className="records-summary" aria-label="Study log summary">
        <div className="records-summary__item">
          <span>Records saved</span>
          <strong>{String(sessions.length).padStart(2, '0')}</strong>
        </div>
        <div className="records-summary__item">
          <span>Total time</span>
          <strong>{formatDuration(totalMinutes)}</strong>
        </div>
        <div className="records-summary__item">
          <span>Subjects</span>
          <strong>{String(subjects.length).padStart(2, '0')}</strong>
        </div>
        <div className="records-summary__item records-summary__item--wide">
          <span>Filed in this browser</span>
          <strong>Local only</strong>
        </div>
        <button type="button" className="btn btn--primary records-summary__add" onClick={onAddSession}>
          <Plus size={16} aria-hidden="true" /> Log a session
        </button>
      </div>

      <section className="filter-panel" aria-label="Filter study records">
        <div className="filter-top">
          <div className="filter-search">
            <Search size={17} aria-hidden="true" />
            <label className="visually-hidden" htmlFor="record-search">
              Search study records
            </label>
            <input
              id="record-search"
              type="search"
              placeholder="Search a subject or topic…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {query ? (
              <button
                type="button"
                className="filter-clear-input"
                onClick={() => setQuery('')}
                aria-label="Clear search"
              >
                ×
              </button>
            ) : null}
          </div>

          <div className="range-presets" aria-label="Quick date ranges">
            {(
              [
                ['all', 'All time'],
                ['7', 'Last 7 days'],
                ['30', 'Last 30 days'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={rangePreset === value ? 'is-selected' : ''}
                onClick={() => applyRange(value)}
                aria-pressed={rangePreset === value}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-grid">
          <label className="field field--compact">
            <span className="field__label">
              <SlidersHorizontal size={12} aria-hidden="true" /> Subject
            </span>
            <select
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
            >
              <option value="all">All subjects</option>
              {subjects.map((item) => (
                <option value={item} key={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="field field--compact">
            <span className="field__label">
              <CalendarRange size={12} aria-hidden="true" /> From
            </span>
            <input
              type="date"
              value={fromDate}
              max={toDate || today}
              onChange={(event) => {
                setFromDate(event.target.value)
                setRangePreset('custom')
              }}
            />
          </label>

          <label className="field field--compact">
            <span className="field__label">To</span>
            <input
              type="date"
              value={toDate}
              min={fromDate || undefined}
              max={today}
              onChange={(event) => {
                setToDate(event.target.value)
                setRangePreset('custom')
              }}
            />
          </label>
        </div>

        {rangeError ? (
          <p className="filter-error" role="alert">
            {rangeError}
          </p>
        ) : null}

        <div className="filter-foot">
          <p>
            Showing <strong>{filtered.length}</strong> of {sessions.length}{' '}
            {sessions.length === 1 ? 'record' : 'records'}
          </p>
          <button
            type="button"
            className="link-button"
            onClick={clearFilters}
            disabled={!hasFilters}
          >
            <RotateCcw size={13} aria-hidden="true" /> Reset filters
          </button>
        </div>
      </section>

      {sessions.length === 0 ? (
        <section className="panel records-empty">
          <Database size={28} aria-hidden="true" />
          <h2>No saved sessions yet</h2>
          <p>Your history will live here after the first log, even after refresh.</p>
          <button type="button" className="btn btn--primary" onClick={onAddSession}>
            <Plus size={15} /> Add first session
          </button>
        </section>
      ) : filtered.length === 0 ? (
        <section className="panel records-empty">
          <Search size={28} aria-hidden="true" />
          <h2>No matching sessions</h2>
          <p>Try a wider date range or clear one of the filters.</p>
          <button type="button" className="btn btn--ghost" onClick={clearFilters}>
            <RotateCcw size={15} /> Clear filters
          </button>
        </section>
      ) : (
        <section className="panel records-panel" aria-label="Saved study sessions">
          <div className="records-head" aria-hidden="true">
            <span>Session</span>
            <span>Date</span>
            <span>Time</span>
            <span>Confidence</span>
            <span>Actions</span>
          </div>
          <div className="records-list">
            {filtered.map((session) => (
              <article className="record-row" key={session.id}>
                <div className="record-subject">
                  <span
                    className="record-subject__avatar"
                    style={{ backgroundColor: subjectColor(session.subject) }}
                    aria-hidden="true"
                  >
                    {subjectInitials(session.subject)}
                  </span>
                  <div>
                    <strong>{session.subject}</strong>
                    <span>{session.topic || 'General study'}</span>
                  </div>
                </div>

                <div className="record-meta">
                  <div className="record-date">
                    <span>{formatShortDate(session.date)}</span>
                    <small>{relativeDayLabel(session.date, today)}</small>
                  </div>

                  <div className="record-duration">
                    <Clock3 size={13} aria-hidden="true" />
                    <span>{formatDuration(session.minutes)}</span>
                    <span className="visually-hidden">
                      Logged on {formatLongDate(session.date)}
                    </span>
                  </div>

                  <div className="record-confidence">
                    <ConfidenceMeter value={session.confidence} showLabel />
                  </div>
                </div>

                <div className="record-actions">
                  <button
                    type="button"
                    className="icon-button"
                    onClick={() => onEdit(session)}
                    aria-label={`Edit ${session.subject} session from ${formatShortDate(
                      session.date,
                    )}`}
                    title="Edit record"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-button icon-button--danger"
                    onClick={() => onDelete(session)}
                    aria-label={`Delete ${session.subject} session from ${formatShortDate(
                      session.date,
                    )}`}
                    title="Delete record"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
