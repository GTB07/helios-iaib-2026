import { addDaysKey, todayKey } from './date'
import type { PersistedState, Settings, StudySession } from './types'

export const DEFAULT_WEEKLY_GOAL = 10

export function defaultSettings(): Settings {
  return {
    weeklyGoalHours: DEFAULT_WEEKLY_GOAL,
    examLabel: '',
    examDate: '',
  }
}

function makeDemoSession(
  today: string,
  demoId: string,
  daysAgo: number,
  subject: string,
  topic: string,
  minutes: number,
  confidence: number,
): StudySession {
  const timestamp = new Date(Date.now() - daysAgo * 86_400_000).toISOString()
  return {
    id: `demo-${demoId}`,
    date: addDaysKey(today, -daysAgo),
    subject,
    topic,
    minutes,
    confidence,
    createdAt: timestamp,
    updatedAt: timestamp,
  }
}

export function createDemoState(): PersistedState {
  const today = todayKey()

  return {
    version: 1,
    mode: 'demo',
    settings: {
      weeklyGoalHours: 10,
      examLabel: 'Semester finals',
      examDate: addDaysKey(today, 18),
    },
    sessions: [
      makeDemoSession(
        today,
        'maths-1',
        1,
        'Mathematics',
        'Quadratic equations',
        45,
        3,
      ),
      makeDemoSession(
        today,
        'english-1',
        2,
        'English',
        'Essay structure',
        35,
        4,
      ),
      makeDemoSession(
        today,
        'science-1',
        3,
        'Science',
        'Cell division',
        30,
        2,
      ),
      makeDemoSession(
        today,
        'history-1',
        4,
        'History',
        'Cold War timeline',
        25,
        1,
      ),
      makeDemoSession(
        today,
        'maths-2',
        5,
        'Mathematics',
        'Trigonometry drill',
        25,
        4,
      ),
      makeDemoSession(
        today,
        'science-2',
        6,
        'Science',
        'Periodic table recall',
        20,
        5,
      ),
      makeDemoSession(
        today,
        'cs-1',
        14,
        'Computer Science',
        'Sorting algorithms',
        50,
        4,
      ),
    ],
  }
}

export function createPersonalState(
  settings: Settings = defaultSettings(),
): PersistedState {
  return {
    version: 1,
    mode: 'personal',
    settings,
    sessions: [],
  }
}
