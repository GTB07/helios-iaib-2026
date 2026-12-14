import { isValidDateKey } from './date'
import { DEFAULT_WEEKLY_GOAL, defaultSettings } from './demo'
import { normalizeSubject } from './subjects'
import type {
  DataMode,
  PersistedState,
  Settings,
  StudySession,
} from './types'

export const STORAGE_KEY = 'helios:state:v1'
export const LEGACY_STORAGE_KEY = 'studysprint:state:v1'

function isValidIsoDate(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value))
}

function sanitizeSession(value: unknown): StudySession | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Record<string, unknown>

  if (typeof raw.date !== 'string' || !isValidDateKey(raw.date)) return null
  if (typeof raw.subject !== 'string') return null

  const subject = normalizeSubject(raw.subject)
  const minutes = Number(raw.minutes)
  const confidence = Number(raw.confidence)

  if (!subject) return null
  if (!Number.isFinite(minutes) || minutes <= 0) return null
  if (!Number.isInteger(confidence) || confidence < 1 || confidence > 5) {
    return null
  }

  const id =
    typeof raw.id === 'string' && raw.id.trim()
      ? raw.id
      : `session-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const now = new Date().toISOString()

  return {
    id,
    date: raw.date,
    subject,
    topic: typeof raw.topic === 'string' ? raw.topic.slice(0, 100) : '',
    minutes: Math.round(minutes),
    confidence,
    createdAt: isValidIsoDate(raw.createdAt) ? raw.createdAt : now,
    updatedAt: isValidIsoDate(raw.updatedAt) ? raw.updatedAt : now,
  }
}

function sanitizeSettings(value: unknown): Settings {
  const fallback = defaultSettings()
  if (!value || typeof value !== 'object') return fallback
  const raw = value as Record<string, unknown>

  const goal = Number(raw.weeklyGoalHours)
  const weeklyGoalHours =
    Number.isFinite(goal) && goal > 0 ? Math.min(goal, 168) : DEFAULT_WEEKLY_GOAL

  return {
    weeklyGoalHours,
    examLabel:
      typeof raw.examLabel === 'string' ? raw.examLabel.slice(0, 60) : '',
    examDate:
      typeof raw.examDate === 'string' && isValidDateKey(raw.examDate)
        ? raw.examDate
        : '',
  }
}

export function loadState(): PersistedState | null {
  try {
    // Read the pre-rebrand key once so existing local study logs survive the
    // HELIOS rename. The next save writes the new key and retires the old one.
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEY)
    if (!raw) return null

    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    const candidate = parsed as Record<string, unknown>

    const sessions = Array.isArray(candidate.sessions)
      ? candidate.sessions
          .map(sanitizeSession)
          .filter((session): session is StudySession => session !== null)
      : []
    const mode: DataMode =
      candidate.mode === 'demo' ? 'demo' : 'personal'

    return {
      version: 1,
      sessions,
      settings: sanitizeSettings(candidate.settings),
      mode,
    }
  } catch {
    return null
  }
}

export function saveState(state: PersistedState): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    window.localStorage.removeItem(LEGACY_STORAGE_KEY)
    return true
  } catch {
    return false
  }
}

export function clearStoredState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
    window.localStorage.removeItem(LEGACY_STORAGE_KEY)
  } catch {
    // The app can continue in memory if browser storage is unavailable.
  }
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `session-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}
