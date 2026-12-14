import { useState, type FormEvent } from 'react'
import {
  CalendarClock,
  Database,
  Download,
  Eraser,
  Moon,
  Save,
  Sun,
  Target,
} from 'lucide-react'
import { isValidDateKey } from '../lib/date'
import type { Theme } from '../lib/theme'
import type { DataMode, Settings } from '../lib/types'
import { Modal } from './Modal'

interface SettingsModalProps {
  settings: Settings
  mode: DataMode
  today: string
  theme: Theme
  onThemeChange: (theme: Theme) => void
  onClose: () => void
  onSave: (settings: Settings) => void
  onLoadDemo: () => void
  onStartFresh: () => void
  onExport: () => void
}

type Confirmation = 'demo' | 'fresh' | null

const GOAL_PRESETS = [5, 8, 10, 12, 15]

export function SettingsModal({
  settings,
  mode,
  today,
  theme,
  onThemeChange,
  onClose,
  onSave,
  onLoadDemo,
  onStartFresh,
  onExport,
}: SettingsModalProps) {
  const [goal, setGoal] = useState(String(settings.weeklyGoalHours))
  const [examLabel, setExamLabel] = useState(settings.examLabel)
  const [examDate, setExamDate] = useState(settings.examDate)
  const [goalError, setGoalError] = useState('')
  const [examError, setExamError] = useState('')
  const [confirmation, setConfirmation] = useState<Confirmation>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setGoalError('')
    setExamError('')

    const numericGoal = Number(goal)
    if (!goal.trim() || !Number.isFinite(numericGoal) || numericGoal <= 0) {
      setGoalError('Enter a weekly goal greater than zero.')
      document.getElementById('weekly-goal')?.focus()
      return
    }
    if (numericGoal > 168) {
      setGoalError('A weekly study goal cannot exceed 168 hours.')
      document.getElementById('weekly-goal')?.focus()
      return
    }

    if (examDate) {
      if (!isValidDateKey(examDate)) {
        setExamError('Enter a real exam date.')
        document.getElementById('exam-date')?.focus()
        return
      }
      if (examDate < today) {
        setExamError('Exam countdown dates must be today or in the future.')
        document.getElementById('exam-date')?.focus()
        return
      }
      if (!examLabel.trim()) {
        setExamError('Add a name for the exam or clear the date.')
        document.getElementById('exam-label')?.focus()
        return
      }
    } else if (examLabel.trim()) {
      setExamError('Add an exam date or clear the exam name.')
      document.getElementById('exam-date')?.focus()
      return
    }

    onSave({
      weeklyGoalHours: numericGoal,
      examLabel: examLabel.trim(),
      examDate: examDate,
    })
  }

  return (
    <Modal
      eyebrow="Setup"
      title="Tune your study week"
      onClose={onClose}
      className="modal-panel--settings"
    >
      <form className="settings-form" onSubmit={handleSubmit} noValidate>
        <section className="settings-block">
          <div className="settings-block__head">
            <span className="settings-icon" aria-hidden="true">
              {theme === 'light' ? <Sun size={17} /> : <Moon size={17} />}
            </span>
            <div>
              <h3>Appearance</h3>
              <p>Choose a paper-light workspace or a midnight observatory.</p>
            </div>
          </div>
          <div className="theme-switch" role="group" aria-label="Colour theme">
            <button
              type="button"
              className={theme === 'light' ? 'is-selected' : ''}
              aria-pressed={theme === 'light'}
              onClick={() => onThemeChange('light')}
            >
              <Sun size={15} aria-hidden="true" />
              Light
            </button>
            <button
              type="button"
              className={theme === 'dark' ? 'is-selected' : ''}
              aria-pressed={theme === 'dark'}
              onClick={() => onThemeChange('dark')}
            >
              <Moon size={15} aria-hidden="true" />
              Dark
            </button>
          </div>
        </section>

        <section className="settings-block">
          <div className="settings-block__head">
            <span className="settings-icon" aria-hidden="true">
              <Target size={17} />
            </span>
            <div>
              <h3>Weekly study target</h3>
              <p>Measured over the last 7 days, including today.</p>
            </div>
          </div>
          <div className="settings-row">
            <label className="field">
              <span className="field__label">Hours per week</span>
              <div className="goal-input">
                <input
                  id="weekly-goal"
                  data-autofocus
                  type="number"
                  min="0.5"
                  max="168"
                  step="0.5"
                  value={goal}
                  onChange={(event) => {
                    setGoal(event.target.value)
                    setGoalError('')
                  }}
                  aria-invalid={Boolean(goalError)}
                  required
                />
                <span>hrs</span>
              </div>
              {goalError ? (
                <span className="field__error" role="alert">
                  {goalError}
                </span>
              ) : null}
            </label>
            <div className="goal-presets" aria-label="Goal presets">
              {GOAL_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={goal === String(preset) ? 'is-selected' : ''}
                  onClick={() => {
                    setGoal(String(preset))
                    setGoalError('')
                  }}
                >
                  {preset}h
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="settings-block">
          <div className="settings-block__head">
            <span className="settings-icon" aria-hidden="true">
              <CalendarClock size={17} />
            </span>
            <div>
              <h3>Exam countdown</h3>
              <p>Optional. Adds a dated milestone to your dashboard.</p>
            </div>
          </div>
          <div className="form-grid form-grid--settings">
            <label className="field">
              <span className="field__label">Exam name</span>
              <input
                id="exam-label"
                type="text"
                value={examLabel}
                maxLength={60}
                placeholder="e.g. Semester finals"
                onChange={(event) => {
                  setExamLabel(event.target.value)
                  setExamError('')
                }}
              />
            </label>
            <label className="field">
              <span className="field__label">Exam date</span>
              <input
                id="exam-date"
                type="date"
                min={today}
                value={examDate}
                onChange={(event) => {
                  setExamDate(event.target.value)
                  setExamError('')
                }}
              />
            </label>
          </div>
          {examError ? (
            <p className="field__error" role="alert">
              {examError}
            </p>
          ) : null}
        </section>

        <div className="form-actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary">
            <Save size={15} aria-hidden="true" />
            Save settings
          </button>
        </div>

        <section className="data-tools">
          <div className="settings-block__head">
            <span className="settings-icon" aria-hidden="true">
              <Database size={17} />
            </span>
            <div>
              <h3>Your local data</h3>
              <p>
                Sessions stay in this browser only. Download a JSON backup any
                time.
              </p>
            </div>
          </div>

          {confirmation ? (
            <div className="inline-confirm" role="alert">
              <p>
                {confirmation === 'demo'
                  ? 'This replaces everything with a fresh fictional sample week.'
                  : 'This clears all saved sessions and starts a personal log.'}
              </p>
              <div className="inline-confirm__actions">
                <button
                  type="button"
                  className="btn btn--ghost btn--small"
                  onClick={() => setConfirmation(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn--primary btn--small"
                  onClick={confirmation === 'demo' ? onLoadDemo : onStartFresh}
                >
                  {confirmation === 'demo' ? 'Load sample' : 'Start fresh'}
                </button>
              </div>
            </div>
          ) : (
            <div className="data-tools__actions">
              <button
                type="button"
                className="btn btn--soft btn--small"
                onClick={onExport}
              >
                <Download size={14} aria-hidden="true" />
                Download data
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--small"
                onClick={() => setConfirmation('demo')}
              >
                <Database size={14} aria-hidden="true" />
                {mode === 'demo' ? 'Refresh sample week' : 'Load sample week'}
              </button>
              <button
                type="button"
                className="btn btn--danger btn--small"
                onClick={() => setConfirmation('fresh')}
              >
                <Eraser size={14} aria-hidden="true" />
                Start fresh
              </button>
            </div>
          )}
        </section>

        <p className="settings-about">
          <Sun size={14} aria-hidden="true" />
          <span>
            <strong>HELIOS</strong> — Heuristic Engine for Learning, Insights
            &amp; Organized Study
          </span>
        </p>
      </form>
    </Modal>
  )
}
