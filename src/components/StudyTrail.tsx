import { Star } from 'lucide-react'
import type { CSSProperties } from 'react'
import { formatDuration, type DailyPoint } from '../lib/metrics'
import { subjectColor, subjectInitials } from '../lib/subjects'
import type { StudySession } from '../lib/types'

interface StudyTrailProps {
  dailyPoints: DailyPoint[]
  sessions: StudySession[]
}

const NODE_X = [11, 23.5, 36, 49, 62, 74.5, 88]
const NODE_Y = [64, 36, 58, 76, 44, 28, 52]
const DAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

// A calm S-curve through every day-stop. Building it from the same anchors as
// the nodes keeps the trail and the bubbles locked together.
function buildTrailPath(): string {
  let path = `M ${NODE_X[0]} ${NODE_Y[0]}`
  for (let index = 1; index < NODE_X.length; index += 1) {
    const midX = (NODE_X[index - 1] + NODE_X[index]) / 2
    path += ` C ${midX} ${NODE_Y[index - 1]}, ${midX} ${NODE_Y[index]}, ${
      NODE_X[index]
    } ${NODE_Y[index]}`
  }
  return path
}

const TRAIL_PATH = buildTrailPath()

function weekdayInitial(date: string): string {
  const parsed = new Date(`${date}T12:00:00`)
  return DAY_INITIALS[parsed.getDay()] ?? '·'
}

function topSubjectForDay(
  sessions: StudySession[],
  date: string,
): { name: string; color: string; minutes: number } | null {
  const totals = new Map<string, { name: string; minutes: number }>()
  for (const session of sessions) {
    if (session.date !== date) continue
    const key = session.subject.toLowerCase()
    const existing = totals.get(key)
    if (existing) {
      existing.minutes += session.minutes
    } else {
      totals.set(key, { name: session.subject, minutes: session.minutes })
    }
  }

  const top = [...totals.values()].sort(
    (left, right) => right.minutes - left.minutes,
  )[0]
  return top
    ? { ...top, color: subjectColor(top.name) }
    : null
}

export function StudyTrail({ dailyPoints, sessions }: StudyTrailProps) {
  const maxMinutes = Math.max(
    ...dailyPoints.map((point) => point.minutes),
    1,
  )

  const days = dailyPoints.map((point) => {
    const top = topSubjectForDay(sessions, point.date)
    const subjectNames = [
      ...new Set(
        sessions
          .filter((session) => session.date === point.date)
          .map((session) => session.subject),
      ),
    ]
    const size =
      point.minutes === 0
        ? 18
        : Math.round(30 + (point.minutes / maxMinutes) * 24)
    const title =
      point.minutes > 0
        ? `${point.date}: ${formatDuration(point.minutes)} · ${subjectNames.join(', ')}`
        : `${point.date}: no study logged`

    return {
      ...point,
      top,
      size,
      title,
      weekday: weekdayInitial(point.date),
      initials: top ? subjectInitials(top.name) : '',
    }
  })

  const bestIndex = days.reduce((best, day, index) => {
    if (day.minutes === 0) return best
    if (best === -1 || day.minutes > days[best].minutes) return index
    return best
  }, -1)

  return (
    <div className="study-trail">
      <div className="study-trail__plot" aria-hidden="true">
        <svg
          className="study-trail__terrain"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          focusable="false"
        >
          <path
            className="trail-terrain trail-terrain--sun"
            d="M 58 -4 C 70 6 82 0 90 10 S 103 16 104 4 L 104 -4 Z"
          />
          <path
            className="trail-terrain trail-terrain--blue"
            d="M -4 96 C 16 82 30 102 50 90 S 82 78 104 92 L 104 104 L -4 104 Z"
          />
          <path
            className="trail-contour"
            d="M -4 50 C 15 38 30 58 50 46 S 84 32 104 46"
          />
          <path
            className="trail-contour"
            d="M -4 74 C 18 62 34 82 58 68 S 88 56 104 68"
          />
        </svg>

        <svg
          className="study-trail__path"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          focusable="false"
        >
          <path
            className="study-trail__path-halo"
            d={TRAIL_PATH}
            vectorEffect="non-scaling-stroke"
          />
          <path
            className="study-trail__path-line"
            d={TRAIL_PATH}
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {days.map((day, index) => (
          <span
            className={`trail-node ${
              day.minutes === 0 ? 'is-empty' : ''
            } ${day.isToday ? 'is-today' : ''}`}
            key={day.date}
            title={day.title}
            style={
              {
                left: `${NODE_X[index]}%`,
                top: `${NODE_Y[index]}%`,
                width: day.size,
                height: day.size,
                '--node-size': `${day.size}px`,
                '--node-color': day.top?.color ?? '#c5c9d4',
              } as CSSProperties
            }
          >
            {day.minutes > 0 && day.size >= 32 ? (
              <span className="trail-node__initials">{day.initials}</span>
            ) : (
              <span className="trail-node__core" />
            )}
            {index === bestIndex ? (
              <span className="trail-node__best">
                <Star size={9} fill="currentColor" />
              </span>
            ) : null}
          </span>
        ))}

        <span className="trail-key">Bigger stop = more minutes</span>
      </div>

      <div className="study-trail__days" role="list" aria-label="Daily study minutes">
        {days.map((day, index) => (
          <div
            className={`trail-day ${day.isToday ? 'is-today' : ''}`}
            key={day.date}
            role="listitem"
            aria-label={`${day.weekday}: ${
              day.minutes > 0 ? formatDuration(day.minutes) : 'no study'
            }`}
            style={{ left: `${NODE_X[index]}%` } as CSSProperties}
          >
            <span className="trail-day__name">{day.weekday}</span>
            <span className="trail-day__minutes">
              {day.minutes > 0 ? formatDuration(day.minutes) : '—'}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
