import { describe, expect, it } from 'vitest'
import {
  addDaysKey,
  daysBetween,
  getRollingWindow,
  isValidDateKey,
  todayKey,
} from '../src/lib/date'
import {
  getDashboardMetrics,
  getExamCountdown,
  getStudyStreak,
  getWeakestSubject,
} from '../src/lib/metrics'
import type { Settings, StudySession } from '../src/lib/types'

const TODAY = '2026-12-06'

function session(
  id: string,
  date: string,
  subject: string,
  minutes: number,
  confidence: number,
  topic = 'General revision',
): StudySession {
  const stamp = `${date}T12:00:00.000Z`
  return {
    id,
    date,
    subject,
    topic,
    minutes,
    confidence,
    createdAt: stamp,
    updatedAt: stamp,
  }
}

const demoWeek: StudySession[] = [
  session('math-1', '2026-12-05', 'Mathematics', 45, 3, 'Quadratic equations'),
  session('english-1', '2026-12-04', 'English', 35, 4, 'Essay structure'),
  session('science-1', '2026-12-03', 'Science', 30, 2, 'Cell division'),
  session('history-1', '2026-12-02', 'History', 25, 1, 'Cold War timeline'),
  session('math-2', '2026-12-01', 'Mathematics', 25, 4, 'Trigonometry drill'),
  session('science-2', '2026-11-30', 'Science', 20, 5, 'Periodic table'),
  session('cs-1', '2026-11-22', 'Computer Science', 50, 4, 'Sorting algorithms'),
]

const settings: Settings = {
  weeklyGoalHours: 10,
  examLabel: 'Semester finals',
  examDate: '2026-12-24',
}

describe('local date helpers', () => {
  it('validates real calendar dates and rejects impossible dates', () => {
    expect(isValidDateKey('2026-12-06')).toBe(true)
    expect(isValidDateKey('2026-02-29')).toBe(false)
    expect(isValidDateKey('2024-02-29')).toBe(true)
    expect(isValidDateKey('2026-13-01')).toBe(false)
    expect(isValidDateKey('not-a-date')).toBe(false)
  })

  it('builds a 7-day rolling window including today', () => {
    expect(getRollingWindow(TODAY)).toEqual({
      start: '2026-11-30',
      end: TODAY,
    })
  })

  it('adds days and measures calendar differences safely', () => {
    expect(addDaysKey('2026-03-01', -1)).toBe('2026-02-28')
    expect(addDaysKey('2026-12-31', 1)).toBe('2027-01-01')
    expect(daysBetween('2026-11-30', '2026-12-06')).toBe(6)
    expect(daysBetween('2026-12-06', '2026-11-30')).toBe(-6)
  })
})

describe('dashboard calculations', () => {
  const metrics = getDashboardMetrics(demoWeek, settings, TODAY)

  it('calculates the required 7-day total, goal and shortfall', () => {
    expect(metrics.windowStart).toBe('2026-11-30')
    expect(metrics.windowEnd).toBe(TODAY)
    expect(metrics.totalMinutes).toBe(180)
    expect(metrics.totalDurationLabel).toBe('3h')
    expect(metrics.remainingHoursLabel).toBe('7')
    expect(metrics.percent).toBe(30)
    expect(metrics.achieved).toBe(false)
  })

  it('excludes sessions older than the rolling window', () => {
    const old = session('old', '2026-11-29', 'Mathematics', 999, 5)
    const next = getDashboardMetrics([...demoWeek, old], settings, TODAY)
    expect(next.totalMinutes).toBe(180)
    expect(next.weekSessionCount).toBe(6)
  })

  it('includes a session exactly six days ago and today', () => {
    const boundary = session('today', TODAY, 'Science', 30, 4)
    const next = getDashboardMetrics([...demoWeek, boundary], settings, TODAY)
    expect(next.weekSessionCount).toBe(7)
    expect(next.totalMinutes).toBe(210)
    expect(next.dailyPoints.at(-1)?.minutes).toBe(30)
  })

  it('builds the subject chart in descending time order', () => {
    expect(metrics.subjectBreakdown.map((subject) => subject.name)).toEqual([
      'Mathematics',
      'Science',
      'English',
      'History',
    ])
    expect(metrics.subjectBreakdown[0].minutes).toBe(70)
    expect(metrics.subjectBreakdown[0].share).toBeCloseTo(70 / 180)
  })

  it('finds the weakest subject using lowest recorded confidence', () => {
    expect(metrics.weakest).toMatchObject({
      subject: 'History',
      confidence: 1,
      date: '2026-12-02',
      sessionCount: 1,
      averageConfidence: 1,
    })
  })

  it('shows the exact required dynamic alerts', () => {
    const messages = metrics.alerts.map((alert) => alert.message)
    expect(messages).toContain(
      "You haven't studied Science for 3 days. Time to revise it!",
    )
    expect(messages).toContain("You're 7 hours short of this week's target.")
  })

  it('removes a neglect alert after a recent session is added', () => {
    const next = getDashboardMetrics(
      [...demoWeek, session('science-today', TODAY, 'Science', 30, 4)],
      settings,
      TODAY,
    )
    expect(
      next.alerts.some((alert) => alert.message.includes('studied Science for')),
    ).toBe(false)
    expect(
      next.alerts.some((alert) =>
        alert.message.includes("You're 6.5 hours short"),
      ),
    ).toBe(true)
  })

  it('recalculates goal progress when the target changes', () => {
    const next = getDashboardMetrics(demoWeek, {
      ...settings,
      weeklyGoalHours: 8,
    }, TODAY)
    expect(next.percent).toBe(37.5)
    expect(next.remainingHoursLabel).toBe('5')
  })

  it('counts consecutive study days from today or yesterday', () => {
    expect(getStudyStreak(demoWeek, TODAY)).toBe(6)
    const next = getDashboardMetrics(
      [...demoWeek, session('today', TODAY, 'Science', 25, 4)],
      settings,
      TODAY,
    )
    expect(next.streak).toBe(7)
  })

  it('returns no weakest subject for an empty history', () => {
    expect(getWeakestSubject([])).toBeNull()
    const empty = getDashboardMetrics([], settings, TODAY)
    expect(empty.alerts.some((alert) => alert.kind === 'empty')).toBe(true)
  })

  it('computes the exam countdown', () => {
    expect(getExamCountdown(settings, TODAY)).toEqual({
      label: 'Semester finals',
      date: '2026-12-24',
      days: 18,
    })
    expect(getExamCountdown({ ...settings, examDate: '2026-12-01' }, TODAY)).toBeNull()
  })
})

describe('current browser date', () => {
  it('round-trips a local date key', () => {
    expect(isValidDateKey(todayKey())).toBe(true)
  })
})
