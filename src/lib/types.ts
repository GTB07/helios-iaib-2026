export type ViewName = 'overview' | 'records' | 'coach'

export type DataMode = 'demo' | 'personal'

export interface StudySession {
  id: string
  date: string
  subject: string
  topic: string
  minutes: number
  confidence: number
  createdAt: string
  updatedAt: string
}

export interface Settings {
  weeklyGoalHours: number
  examLabel: string
  examDate: string
}

export interface PersistedState {
  version: 1
  sessions: StudySession[]
  settings: Settings
  mode: DataMode
}

export interface SessionDraft {
  date: string
  subject: string
  topic: string
  minutes: number
  confidence: number
}
