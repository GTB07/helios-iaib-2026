import {
  formatDuration,
  formatHoursNumber,
  getSortedSessions,
  type DashboardMetrics,
} from './metrics'
import { formatLongDate, relativeDayLabel } from './date'
import type { StudySession } from './types'

export interface CoachInsight {
  id: string
  tag: string
  title: string
  body: string
  tone: 'focus' | 'goal' | 'pattern' | 'success'
}

export interface CoachAnswer {
  id: string
  prompt: string
  response: string
}

export const COACH_PROMPTS = [
  { id: 'study-next', label: 'What should I study today?' },
  { id: 'goal-status', label: 'How close am I to my goal?' },
  { id: 'neglected', label: 'What am I avoiding?' },
  { id: 'confidence', label: 'How is my confidence?' },
] as const

export function generateCoachInsights(
  metrics: DashboardMetrics,
  sessions: StudySession[],
): CoachInsight[] {
  const insights: CoachInsight[] = []
  const weakest = metrics.weakest

  if (weakest) {
    const lastSeen = relativeDayLabel(weakest.date, metrics.today)
    insights.push({
      id: 'weakest-signal',
      tag: 'Priority focus',
      title: `${weakest.subject} needs a rescue block`,
      body: `Your lowest confidence is ${weakest.confidence}/5, last logged ${lastSeen.toLowerCase()}. Try 25 minutes of active recall, then log how it feels.`,
      tone: 'focus',
    })
  } else {
    insights.push({
      id: 'no-signal',
      tag: 'Priority focus',
      title: 'Start with one honest session',
      body: 'Log one session and your coach will start separating strong subjects from the ones that need attention.',
      tone: 'focus',
    })
  }

  if (metrics.remainingMinutes > 0) {
    insights.push({
      id: 'goal-gap',
      tag: 'Goal trajectory',
      title: `${metrics.remainingHoursLabel}h still on the board`,
      body: `You have banked ${metrics.totalDurationLabel} of your ${metrics.goalHours}h target. A 25-minute block today would move the bar by ${Math.min(
        100,
        Math.round((25 / metrics.goalMinutes) * 100),
      )}%.`,
      tone: 'goal',
    })
  } else {
    insights.push({
      id: 'goal-cleared',
      tag: 'Goal trajectory',
      title: 'Weekly target cleared',
      body: `${metrics.totalDurationLabel} logged against a ${metrics.goalHours}h target. Protect the lead with one short revision session.`,
      tone: 'success',
    })
  }

  if (metrics.streak > 0) {
    insights.push({
      id: 'streak',
      tag: 'Consistency',
      title: `${metrics.streak}-day study streak`,
      body: 'You have activity on consecutive days. Do not break the chain — a 15-minute retrieval session still counts.',
      tone: 'pattern',
    })
  } else {
    insights.push({
      id: 'streak-empty',
      tag: 'Consistency',
      title: 'No active streak',
      body: 'One session today starts a new streak. Small and repeatable beats one huge cram session.',
      tone: 'pattern',
    })
  }

  if (metrics.weekSubjectCount > 0) {
    const leading = metrics.subjectBreakdown[0]
    const least = [...metrics.subjectBreakdown].sort(
      (left, right) => left.minutes - right.minutes,
    )[0]
    insights.push({
      id: 'distribution',
      tag: 'Time distribution',
      title: `${leading.name} is absorbing ${Math.round(leading.share * 100)}% of your week`,
      body: `${least.name} got the least time (${formatDuration(least.minutes)}). If the goal is balance, give it the next 25-minute slot.`,
      tone: 'pattern',
    })
  } else {
    const latest = getSortedSessions(sessions)[0]
    insights.push({
      id: 'quiet-week',
      tag: 'Time distribution',
      title: 'No study time logged in the last 7 days',
      body: latest
        ? `Your latest entry was ${formatLongDate(latest.date)}. Add a small session now to get the trail moving again.`
        : 'Add your first entry and this panel will fill with patterns from your own week, not generic advice.',
      tone: 'pattern',
    })
  }

  return insights.slice(0, 4)
}

function answerSubjectQuestion(
  text: string,
  metrics: DashboardMetrics,
  sessions: StudySession[],
): string | null {
  const subjectNames = [...new Set(sessions.map((session) => session.subject))].sort(
    (left, right) => right.length - left.length,
  )
  const subject = subjectNames.find((name) =>
    text.includes(name.toLowerCase()),
  )

  if (!subject) return null

  const subjectSessions = sessions
    .filter((session) => session.subject === subject)
    .sort((left, right) => right.date.localeCompare(left.date))

  if (subjectSessions.length === 0) return null

  const totalMinutes = subjectSessions.reduce(
    (sum, session) => sum + session.minutes,
    0,
  )
  const averageConfidence =
    subjectSessions.reduce((sum, session) => sum + session.confidence, 0) /
    subjectSessions.length
  const week = metrics.subjectBreakdown.find(
    (entry) => entry.key === subject.toLowerCase(),
  )
  const lastSeen = relativeDayLabel(
    subjectSessions[0].date,
    metrics.today,
  ).toLowerCase()
  const needsAttention =
    averageConfidence <= 2.4 || (week?.daysSinceLast ?? 0) >= 5

  return `${subject}: ${formatDuration(totalMinutes)} logged all-time across ${
    subjectSessions.length
  } ${
    subjectSessions.length === 1 ? 'session' : 'sessions'
  }. ${week ? `${formatDuration(week.minutes)} this week` : 'No minutes this week'}. Average confidence ${averageConfidence.toFixed(
    1,
  )}/5, last studied ${lastSeen}.${
    needsAttention
      ? ' A short recall block is the sensible next move.'
      : ' Keep the next block short and specific.'
  }`
}

/**
 * Routes a typed question to the same deterministic coach logic used by the
 * suggested prompts. There is deliberately no remote model call.
 */
export function answerCoachQuestion(
  question: string,
  metrics: DashboardMetrics,
  sessions: StudySession[],
): string {
  const text = question
    .toLowerCase()
    .replace(/[’]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()

  if (!text) {
    return 'Ask about a subject, your weekly goal, confidence, what you are avoiding or your streak.'
  }

  const subjectAnswer = answerSubjectQuestion(text, metrics, sessions)
  if (subjectAnswer) return subjectAnswer

  if (
    /^(hi|hello|hey|good morning|good afternoon|good evening)\b/.test(text) &&
    text.length <= 25
  ) {
    return 'Hello. Ask me about your saved week, a subject by name, your goal, confidence or what you are avoiding.'
  }

  if (/(streak|consecutive|days in a row|chain)/.test(text)) {
    return metrics.streak > 0
      ? `You're on a ${metrics.streak}-day study streak. Protect it with a 15-minute retrieval session today.`
      : 'No active streak yet. A 15-minute session today starts one.'
  }

  if (/(avoid|neglect|idle|oldest|forgot|skipped|behind|not studied|haven't studied)/.test(text)) {
    return answerCoachPrompt('neglected', metrics, sessions)
  }

  if (/(confidence|confident|rating|weakest|weak|lowest|score|sure)/.test(text)) {
    return answerCoachPrompt('confidence', metrics, sessions)
  }

  if (/(goal|target|remaining|how close|reach my|hit my|left this week|hours left)/.test(text)) {
    return answerCoachPrompt('goal-status', metrics, sessions)
  }

  if (/(summary|overview|how am i|how is my week|how.*doing|how much|how many (hours|minutes)|studied|progress|week go|week look)/.test(text)) {
    const windowSummary = `In the last 7 days you've logged ${metrics.totalDurationLabel} across ${
      metrics.weekSubjectCount
    } ${
      metrics.weekSubjectCount === 1 ? 'subject' : 'subjects'
    }, with a ${metrics.streak}-day streak.`
    if (metrics.achieved) {
      return `${windowSummary} Your ${metrics.goalHours}h target is cleared at ${metrics.percent}%. Keep the next session short and useful.`
    }
    return `${windowSummary} You're ${metrics.remainingHoursLabel}h short of your ${metrics.goalHours}h target.${
      metrics.weakest
        ? ` ${metrics.weakest.subject} has the lowest confidence at ${metrics.weakest.confidence}/5.`
        : ''
    }`
  }

  if (/(study|studying|today|next|start|focus|revise|revision|plan|work on|what should)/.test(text)) {
    return answerCoachPrompt('study-next', metrics, sessions)
  }

  if (/(help|what can you|who are you|how does this work|what do you do|how do i use)/.test(text)) {
    return 'Ask about a subject by name ("How is History going?"), or about your goal, confidence, what you are avoiding, your streak or what to study next. I only use the sessions saved in this browser.'
  }

  if (/(log|add|edit|delete|undo|how do i|how to)/.test(text)) {
    return 'Use the "Log session" button in the header to add a session. In Study log, each row has Edit and Delete actions, and a deleted session can be restored from the toast.'
  }

  return 'I could not map that to your study log. Try asking about a subject by name, your weekly goal, confidence, what you are avoiding or your streak. I only use the sessions saved in this browser.'
}

export function answerCoachPrompt(
  promptId: (typeof COACH_PROMPTS)[number]['id'],
  metrics: DashboardMetrics,
  sessions: StudySession[],
): string {
  const weakest = metrics.weakest

  if (promptId === 'study-next') {
    if (weakest && weakest.subject) {
      const subjectSessions = metrics.subjectBreakdown.find(
        (subject) => subject.key === weakest.subject.toLowerCase(),
      )
      if (subjectSessions && subjectSessions.daysSinceLast >= 3) {
        return `${weakest.subject} is both your lowest-confidence subject and ${subjectSessions.daysSinceLast} days idle. Do a 25-minute recall block on "${weakest.topic || 'recent material'}" and log it with the new confidence score.`
      }
      return `Start with ${weakest.subject}. Its lowest recorded confidence is ${weakest.confidence}/5. Pick one small topic, do 25 minutes of active recall, then log how the rating changes.`
    }
    return 'Log one session first. The coach needs a little data before it can name the highest-value subject.'
  }

  if (promptId === 'goal-status') {
    if (metrics.remainingMinutes > 0) {
      return `You are ${metrics.remainingHoursLabel} hours away from your ${metrics.goalHours}-hour weekly target. You have ${metrics.totalDurationLabel} in the current 7-day window. The dashboard will recalculate the moment you log, edit or delete a session.`
    }
    return `Target cleared: ${metrics.totalDurationLabel} against ${metrics.goalHours} hours. You are ${formatHoursNumber(
      metrics.overMinutes / 60,
    )} hours ahead in this 7-day window.`
  }

  if (promptId === 'neglected') {
    const neglected = [...new Set(sessions.map((session) => session.subject))]
      .map((subject) => {
        const subjectSessions = sessions
          .filter((session) => session.subject === subject)
          .sort((left, right) => right.date.localeCompare(left.date))
        return {
          subject,
          date: subjectSessions[0].date,
          total: subjectSessions.reduce(
            (sum, session) => sum + session.minutes,
            0,
          ),
        }
      })
      .sort((left, right) => left.date.localeCompare(right.date))[0]

    if (!neglected) {
      return 'There is nothing to compare yet. Log a few subjects and your coach will surface the one you are avoiding.'
    }

    return `${neglected.subject} has your oldest last-session date (${formatLongDate(
      neglected.date,
    )}), with ${formatDuration(neglected.total)} logged overall. Put a 25-minute revision block for it on today's plan.`
  }

  if (promptId === 'confidence') {
    if (!weakest) {
      return 'No confidence ratings yet. Every session asks for a 1–5 rating, which gives the coach a simple revision signal.'
    }
    return `${weakest.subject} currently holds your lowest confidence rating: ${weakest.confidence}/5. Across all ${weakest.sessionCount} ${weakest.sessionCount === 1 ? 'session' : 'sessions'}, its average is ${weakest.averageConfidence.toFixed(1)}/5. Revisit the topic and rate it again.`
  }

  return 'The coach is listening. Try one of the prompts above.'
}
