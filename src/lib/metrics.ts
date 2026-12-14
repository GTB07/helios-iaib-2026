import {
  addDaysKey,
  daysBetween,
  getRollingWindow,
  isWithinRange,
  relativeDayLabel,
  todayKey,
} from './date'
import { subjectColor } from './subjects'
import type { Settings, StudySession } from './types'

export interface SubjectSummary {
  key: string
  name: string
  color: string
  minutes: number
  sessions: number
  share: number
  averageConfidence: number
  lastDate: string
  daysSinceLast: number
}

export interface WeakestSubject {
  subject: string
  confidence: number
  date: string
  topic: string
  averageConfidence: number
  sessionCount: number
}

export interface DailyPoint {
  date: string
  minutes: number
  isToday: boolean
}

export type AlertTone = 'warning' | 'danger' | 'info' | 'success'
export type AlertKind = 'inactivity' | 'goal' | 'weak' | 'empty'

export interface SmartAlert {
  id: string
  kind: AlertKind
  tone: AlertTone
  title: string
  message: string
}

export interface DashboardMetrics {
  today: string
  windowStart: string
  windowEnd: string
  weekSessions: StudySession[]
  totalMinutes: number
  totalHours: number
  totalHoursLabel: string
  totalDurationLabel: string
  goalMinutes: number
  goalHours: number
  remainingMinutes: number
  remainingHours: number
  remainingHoursLabel: string
  overMinutes: number
  percent: number
  achieved: boolean
  subjectBreakdown: SubjectSummary[]
  weakest: WeakestSubject | null
  alerts: SmartAlert[]
  streak: number
  dailyPoints: DailyPoint[]
  weekSessionCount: number
  weekSubjectCount: number
  bestDay: DailyPoint | null
}

export interface ExamCountdown {
  label: string
  date: string
  days: number
}

export function formatDuration(minutes: number): string {
  const rounded = Math.max(0, Math.round(minutes))
  const hours = Math.floor(rounded / 60)
  const remainder = rounded % 60
  if (hours === 0) return `${remainder}m`
  if (remainder === 0) return `${hours}h`
  return `${hours}h ${remainder}m`
}

export function hoursNumber(minutes: number): number {
  return Math.round((minutes / 60) * 10) / 10
}

export function formatHoursNumber(hours: number): string {
  const rounded = Math.round(hours * 10) / 10
  if (Number.isInteger(rounded)) return String(rounded)
  return rounded.toFixed(1)
}

export function formatHours(minutes: number): string {
  return formatHoursNumber(minutes / 60)
}

export function formatPercent(value: number): string {
  const rounded = Math.round(value)
  return `${rounded}%`
}

export function getSortedSessions(sessions: StudySession[]): StudySession[] {
  return [...sessions].sort((left, right) => {
    const dateOrder = right.date.localeCompare(left.date)
    if (dateOrder !== 0) return dateOrder
    return right.createdAt.localeCompare(left.createdAt)
  })
}

export function getWeekSessions(
  sessions: StudySession[],
  today = todayKey(),
): StudySession[] {
  const { start, end } = getRollingWindow(today)
  return sessions.filter((session) => isWithinRange(session.date, start, end))
}

export function getSubjectBreakdown(
  sessions: StudySession[],
  today = todayKey(),
): SubjectSummary[] {
  const grouped = new Map<
    string,
    {
      name: string
      minutes: number
      sessions: number
      confidenceSum: number
      lastDate: string
    }
  >()

  for (const session of sessions) {
    const key = session.subject.toLowerCase()
    const existing = grouped.get(key)
    if (existing) {
      existing.minutes += session.minutes
      existing.sessions += 1
      existing.confidenceSum += session.confidence
      if (session.date > existing.lastDate) existing.lastDate = session.date
    } else {
      grouped.set(key, {
        name: session.subject,
        minutes: session.minutes,
        sessions: 1,
        confidenceSum: session.confidence,
        lastDate: session.date,
      })
    }
  }

  const total = [...grouped.values()].reduce(
    (sum, item) => sum + item.minutes,
    0,
  )

  return [...grouped.entries()]
    .map(([key, item]) => ({
      key,
      name: item.name,
      color: subjectColor(item.name),
      minutes: item.minutes,
      sessions: item.sessions,
      share: total > 0 ? item.minutes / total : 0,
      averageConfidence: item.confidenceSum / item.sessions,
      lastDate: item.lastDate,
      daysSinceLast: daysBetween(item.lastDate, today),
    }))
    .sort((left, right) => right.minutes - left.minutes)
}

export function getWeakestSubject(
  sessions: StudySession[],
): WeakestSubject | null {
  if (sessions.length === 0) return null

  const subjectTotals = new Map<string, { minutes: number; count: number; sum: number }>()
  for (const session of sessions) {
    const key = session.subject.toLowerCase()
    const existing = subjectTotals.get(key)
    if (existing) {
      existing.minutes += session.minutes
      existing.count += 1
      existing.sum += session.confidence
    } else {
      subjectTotals.set(key, {
        minutes: session.minutes,
        count: 1,
        sum: session.confidence,
      })
    }
  }

  const ordered = [...sessions].sort((left, right) => {
    const confidenceOrder = left.confidence - right.confidence
    if (confidenceOrder !== 0) return confidenceOrder

    const leftTotals = subjectTotals.get(left.subject.toLowerCase())
    const rightTotals = subjectTotals.get(right.subject.toLowerCase())
    const leftMinutes = leftTotals?.minutes ?? 0
    const rightMinutes = rightTotals?.minutes ?? 0
    if (leftMinutes !== rightMinutes) return leftMinutes - rightMinutes

    return right.date.localeCompare(left.date)
  })

  const chosen = ordered[0]
  const totals = subjectTotals.get(chosen.subject.toLowerCase())

  return {
    subject: chosen.subject,
    confidence: chosen.confidence,
    date: chosen.date,
    topic: chosen.topic,
    averageConfidence: totals ? totals.sum / totals.count : chosen.confidence,
    sessionCount: totals?.count ?? 1,
  }
}

export function getStudyStreak(
  sessions: StudySession[],
  today = todayKey(),
): number {
  const dates = new Set(sessions.map((session) => session.date))
  let cursor = today

  if (!dates.has(cursor)) {
    cursor = addDaysKey(today, -1)
  }

  let streak = 0
  while (dates.has(cursor)) {
    streak += 1
    cursor = addDaysKey(cursor, -1)
  }

  return streak
}

function buildInactivityAlerts(
  sessions: StudySession[],
  today: string,
): SmartAlert[] {
  const lastBySubject = new Map<
    string,
    { name: string; lastDate: string }
  >()

  for (const session of sessions) {
    const key = session.subject.toLowerCase()
    const existing = lastBySubject.get(key)
    if (!existing || session.date > existing.lastDate) {
      lastBySubject.set(key, {
        name: session.subject,
        lastDate: session.date,
      })
    }
  }

  return [...lastBySubject.entries()]
    .map(([key, item]) => {
      const days = daysBetween(item.lastDate, today)
      return { key, ...item, days }
    })
    .filter((item) => item.days >= 3)
    .sort((left, right) => {
      if (left.key === 'science' && right.key !== 'science') return -1
      if (right.key === 'science' && left.key !== 'science') return 1
      return right.days - left.days
    })
    .slice(0, 2)
    .map((item) => ({
      id: `inactive-${item.key}`,
      kind: 'inactivity' as const,
      tone: 'warning' as const,
      title: 'Revision signal',
      message: `You haven't studied ${item.name} for ${item.days} days. Time to revise it!`,
    }))
}

function buildAlerts(
  sessions: StudySession[],
  weekSessions: StudySession[],
  totalMinutes: number,
  goalMinutes: number,
  weakest: WeakestSubject | null,
  today: string,
): SmartAlert[] {
  const alerts: SmartAlert[] = []
  const inactivity = buildInactivityAlerts(sessions, today)
  alerts.push(...inactivity)

  const remainingMinutes = Math.max(0, goalMinutes - totalMinutes)
  if (remainingMinutes > 0) {
    const remainingHours = formatHoursNumber(remainingMinutes / 60)
    const unit = remainingHours === '1' ? 'hour' : 'hours'
    alerts.push({
      id: 'goal-shortfall',
      kind: 'goal',
      tone: 'warning',
      title: 'Weekly target',
      message: `You're ${remainingHours} ${unit} short of this week's target.`,
    })
  } else {
    alerts.push({
      id: 'goal-reached',
      kind: 'goal',
      tone: 'success',
      title: 'Target cleared',
      message: "You've reached this week's study target. Keep the signal strong.",
    })
  }

  const weakestIsInactive = inactivity.some(
    (alert) =>
      alert.id === `inactive-${weakest?.subject.toLowerCase() ?? '---'}`,
  )
  if (weakest && !weakestIsInactive) {
    alerts.push({
      id: `weak-${weakest.subject.toLowerCase()}`,
      kind: 'weak',
      tone: 'info',
      title: 'Confidence check',
      message: `${weakest.subject} has your lowest recorded confidence (${weakest.confidence}/5). A short revision block will help.`,
    })
  }

  if (sessions.length === 0) {
    alerts.unshift({
      id: 'no-data',
      kind: 'empty',
      tone: 'info',
      title: 'A blank trail',
      message:
        'No study sessions yet. Log one session to bring your dashboard to life.',
    })
  } else if (weekSessions.length === 0) {
    alerts.unshift({
      id: 'quiet-week',
      kind: 'empty',
      tone: 'warning',
      title: 'Quiet week',
      message: 'No sessions in the last 7 days. Start with a 25-minute reset.',
    })
  }

  return alerts
}

export function getDashboardMetrics(
  sessions: StudySession[],
  settings: Settings,
  today = todayKey(),
): DashboardMetrics {
  const { start, end } = getRollingWindow(today)
  const weekSessions = getWeekSessions(sessions, today)
  const totalMinutes = weekSessions.reduce(
    (sum, session) => sum + session.minutes,
    0,
  )
  const goalMinutes = Math.round(settings.weeklyGoalHours * 60)
  const subjectBreakdown = getSubjectBreakdown(weekSessions, today)
  const weakest = getWeakestSubject(sessions)
  const remainingMinutes = Math.max(0, goalMinutes - totalMinutes)
  const overMinutes = Math.max(0, totalMinutes - goalMinutes)
  const rawPercent = goalMinutes > 0 ? (totalMinutes / goalMinutes) * 100 : 0

  const dailyPoints: DailyPoint[] = []
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = addDaysKey(today, -offset)
    const minutes = sessions
      .filter((session) => session.date === date)
      .reduce((sum, session) => sum + session.minutes, 0)
    dailyPoints.push({ date, minutes, isToday: offset === 0 })
  }

  const bestDay = dailyPoints.reduce<DailyPoint | null>((best, point) => {
    if (point.minutes === 0) return best
    if (!best || point.minutes > best.minutes) return point
    return best
  }, null)

  return {
    today,
    windowStart: start,
    windowEnd: end,
    weekSessions,
    totalMinutes,
    totalHours: totalMinutes / 60,
    totalHoursLabel: formatHours(totalMinutes),
    totalDurationLabel: formatDuration(totalMinutes),
    goalMinutes,
    goalHours: settings.weeklyGoalHours,
    remainingMinutes,
    remainingHours: remainingMinutes / 60,
    remainingHoursLabel: formatHoursNumber(remainingMinutes / 60),
    overMinutes,
    percent: Math.min(100, rawPercent),
    achieved: totalMinutes >= goalMinutes,
    subjectBreakdown,
    weakest,
    alerts: buildAlerts(
      sessions,
      weekSessions,
      totalMinutes,
      goalMinutes,
      weakest,
      today,
    ),
    streak: getStudyStreak(sessions, today),
    dailyPoints,
    weekSessionCount: weekSessions.length,
    weekSubjectCount: subjectBreakdown.length,
    bestDay,
  }
}

export function getExamCountdown(
  settings: Settings,
  today = todayKey(),
): ExamCountdown | null {
  if (!settings.examDate || !settings.examLabel.trim()) return null
  const days = daysBetween(today, settings.examDate)
  if (days < 0) return null

  return {
    label: settings.examLabel,
    date: settings.examDate,
    days,
  }
}

export function getRecentSessions(
  sessions: StudySession[],
  limit = 5,
): StudySession[] {
  return getSortedSessions(sessions).slice(0, limit)
}

export function getDayLabel(date: string, today = todayKey()): string {
  return relativeDayLabel(date, today)
}

export function getSubjectNames(sessions: StudySession[]): string[] {
  return [...new Set(sessions.map((session) => session.subject))].sort((a, b) =>
    a.localeCompare(b),
  )
}
