import { useState, type FormEvent } from 'react'
import { Clock3, Save, Sparkles } from 'lucide-react'
import { isValidDateKey } from '../lib/date'
import { DEFAULT_SUBJECTS, normalizeSubject } from '../lib/subjects'
import type { SessionDraft, StudySession } from '../lib/types'

interface SessionFormProps {
  initial: StudySession | null
  initialSubject?: string
  today: string
  onSave: (draft: SessionDraft) => void
  onCancel: () => void
}

type FieldName = 'date' | 'subject' | 'minutes' | 'confidence'
type FieldErrors = Partial<Record<FieldName, string>>

const QUICK_MINUTES = [15, 25, 45, 60, 90]

export function SessionForm({
  initial,
  initialSubject,
  today,
  onSave,
  onCancel,
}: SessionFormProps) {
  const [date, setDate] = useState(initial?.date ?? today)
  const [subject, setSubject] = useState(
    initial?.subject ?? initialSubject ?? '',
  )
  const [topic, setTopic] = useState(initial?.topic ?? '')
  const [minutes, setMinutes] = useState(
    initial ? String(initial.minutes) : '',
  )
  const [confidence, setConfidence] = useState(initial?.confidence ?? 0)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formMessage, setFormMessage] = useState('')

  function clearFieldError(field: FieldName) {
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
    setFormMessage('')
  }

  function validate(): FieldErrors {
    const nextErrors: FieldErrors = {}
    const normalizedSubject = subject.trim()
    const numericMinutes = Number(minutes)

    if (!date) {
      nextErrors.date = 'Choose the date of this study session.'
    } else if (!isValidDateKey(date)) {
      nextErrors.date = 'Enter a real calendar date.'
    } else if (date > today) {
      nextErrors.date = 'Study dates cannot be in the future.'
    }

    if (!normalizedSubject) {
      nextErrors.subject = 'Choose or type a subject.'
    } else if (normalizedSubject.length > 40) {
      nextErrors.subject = 'Keep the subject name under 40 characters.'
    }

    if (!minutes.trim()) {
      nextErrors.minutes = 'Enter how many minutes you studied.'
    } else if (
      !Number.isFinite(numericMinutes) ||
      !Number.isInteger(numericMinutes)
    ) {
      nextErrors.minutes = 'Minutes must be a whole number.'
    } else if (numericMinutes <= 0) {
      nextErrors.minutes = 'Minutes must be greater than zero.'
    } else if (numericMinutes > 1_440) {
      nextErrors.minutes = 'A single session cannot exceed 1,440 minutes.'
    }

    if (!confidence) {
      nextErrors.confidence = 'Rate your confidence from 1 to 5.'
    }

    return nextErrors
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormMessage('')
    const nextErrors = validate()
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      setFormMessage('Check the highlighted fields before saving.')
      const firstError = (
        ['date', 'subject', 'minutes', 'confidence'] as FieldName[]
      ).find((field) => nextErrors[field])
      if (firstError) {
        window.setTimeout(() => {
          const field =
            firstError === 'confidence'
              ? document.querySelector<HTMLElement>(
                  'input[name="confidence"]',
                )
              : document.querySelector<HTMLElement>(
                  `[data-field="${firstError}"]`,
                )
          field?.focus()
        }, 20)
      }
      return
    }

    onSave({
      date,
      subject: normalizeSubject(subject),
      topic: topic.trim().replace(/\s+/g, ' '),
      minutes: Number(minutes),
      confidence,
    })
  }

  return (
    <form className="session-form" onSubmit={handleSubmit} noValidate>
      <p className="form-intro">
        <Sparkles size={14} aria-hidden="true" />
        A session can be small. Log what happened and your trail updates right
        away.
      </p>

      <div className="form-grid">
        <label className="field">
          <span className="field__label">Date</span>
          <input
            id="session-date"
            data-field="date"
            type="date"
            value={date}
            max={today}
            onChange={(event) => {
              setDate(event.target.value)
              clearFieldError('date')
            }}
            aria-invalid={Boolean(errors.date)}
            aria-describedby={errors.date ? 'date-error' : undefined}
            required
          />
          {errors.date ? (
            <span className="field__error" id="date-error">
              {errors.date}
            </span>
          ) : null}
        </label>

        <label className="field">
          <span className="field__label">Subject</span>
          <input
            id="session-subject"
            data-field="subject"
            data-autofocus
            type="text"
            list="subject-suggestions"
            value={subject}
            maxLength={40}
            placeholder="e.g. Science"
            autoComplete="off"
            onChange={(event) => {
              setSubject(event.target.value)
              clearFieldError('subject')
            }}
            aria-invalid={Boolean(errors.subject)}
            aria-describedby={errors.subject ? 'subject-error' : undefined}
            required
          />
          <datalist id="subject-suggestions">
            {DEFAULT_SUBJECTS.map((suggestion) => (
              <option value={suggestion} key={suggestion} />
            ))}
          </datalist>
          {errors.subject ? (
            <span className="field__error" id="subject-error">
              {errors.subject}
            </span>
          ) : null}
        </label>

        <label className="field">
          <span className="field__label">Minutes studied</span>
          <div className="minutes-input">
            <Clock3 size={15} aria-hidden="true" />
            <input
              id="session-minutes"
              data-field="minutes"
              type="number"
              inputMode="numeric"
              min="1"
              max="1440"
              step="1"
              value={minutes}
              placeholder="45"
              onChange={(event) => {
                setMinutes(event.target.value)
                clearFieldError('minutes')
              }}
              aria-invalid={Boolean(errors.minutes)}
              aria-describedby={errors.minutes ? 'minutes-error' : undefined}
              required
            />
          </div>
          {errors.minutes ? (
            <span className="field__error" id="minutes-error">
              {errors.minutes}
            </span>
          ) : null}
        </label>

        <label className="field">
          <span className="field__label">
            Topic <span className="field__optional">optional</span>
          </span>
          <input
            id="session-topic"
            type="text"
            value={topic}
            maxLength={100}
            placeholder="e.g. Cell division"
            onChange={(event) => {
              setTopic(event.target.value)
              setFormMessage('')
            }}
          />
        </label>
      </div>

      <div className="quick-minutes" aria-label="Quick minute presets">
        <span>Quick minutes</span>
        {QUICK_MINUTES.map((preset) => (
          <button
            key={preset}
            type="button"
            className={minutes === String(preset) ? 'is-selected' : ''}
            onClick={() => {
              setMinutes(String(preset))
              clearFieldError('minutes')
            }}
          >
            {preset}m
          </button>
        ))}
      </div>

      <fieldset
        className="field confidence-field"
        data-field="confidence"
        aria-describedby={errors.confidence ? 'confidence-error' : undefined}
      >
        <legend className="field__label">
          Confidence rating <span className="field__optional">1 shaky · 5 solid</span>
        </legend>
        <div className="confidence-picker">
          {[1, 2, 3, 4, 5].map((rating) => (
            <label
              key={rating}
              className={`confidence-choice ${
                confidence === rating ? 'is-selected' : ''
              }`}
            >
              <input
                type="radio"
                name="confidence"
                value={rating}
                checked={confidence === rating}
                onChange={() => {
                  setConfidence(rating)
                  clearFieldError('confidence')
                }}
              />
              <strong>{rating}</strong>
              <span>
                {rating === 1
                  ? 'shaky'
                  : rating === 2
                    ? 'unsure'
                    : rating === 3
                      ? 'okay'
                      : rating === 4
                        ? 'good'
                        : 'solid'}
              </span>
            </label>
          ))}
        </div>
        {errors.confidence ? (
          <span className="field__error" id="confidence-error">
            {errors.confidence}
          </span>
        ) : null}
      </fieldset>

      {formMessage ? (
        <p className="form-error" role="alert">
          {formMessage}
        </p>
      ) : null}

      <div className="form-actions">
        <button type="button" className="btn btn--ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn--primary">
          <Save size={15} aria-hidden="true" />
          {initial ? 'Save changes' : 'Log session'}
        </button>
      </div>
    </form>
  )
}
