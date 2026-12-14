import { createElement, useState, type CSSProperties } from 'react'
import {
  Atom,
  BookOpen,
  Code2,
  Dna,
  FlaskConical,
  Globe2,
  Landmark,
  Languages,
  Plus,
  Shapes,
  Sigma,
  Sparkles,
  TestTube2,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react'
import {
  formatDuration,
  getSubjectBreakdown,
  type DashboardMetrics,
  type SubjectSummary,
} from '../lib/metrics'
import type { StudySession } from '../lib/types'
import { ConfidenceMeter } from './Confidence'

interface LearningMapProps {
  sessions: StudySession[]
  metrics: DashboardMetrics
  onAddSession: (subject?: string) => void
}

const MAP_LIMIT = 8

const SUBJECT_ICONS: Record<string, LucideIcon> = {
  mathematics: Sigma,
  science: FlaskConical,
  english: BookOpen,
  history: Landmark,
  'computer science': Code2,
  physics: Atom,
  chemistry: TestTube2,
  biology: Dna,
  economics: TrendingUp,
  geography: Globe2,
  hindi: Languages,
}

function iconForSubject(name: string): LucideIcon {
  return SUBJECT_ICONS[name.toLowerCase()] ?? Shapes
}

function SubjectGlyph({ name }: { name: string }) {
  return createElement(iconForSubject(name), { strokeWidth: 2.2 })
}

// Lowest confidence first, then the subject that has been idle longest. This
// makes the route a revision order, not just another minutes ranking.
function revisionPriority(left: SubjectSummary, right: SubjectSummary): number {
  const confidenceDelta = left.averageConfidence - right.averageConfidence
  if (Math.abs(confidenceDelta) > 0.05) return confidenceDelta

  const idleDelta = right.daysSinceLast - left.daysSinceLast
  if (idleDelta !== 0) return idleDelta

  return left.minutes - right.minutes
}

function spread(count: number, min: number, max: number): number[] {
  if (count <= 1) return [(min + max) / 2]
  return Array.from(
    { length: count },
    (_, index) => min + ((max - min) * index) / (count - 1),
  )
}

interface StopPoint {
  x: number
  y: number
}

// The route snakes through the stops in revision order. Four or more subjects
// get two rows so names and bubbles never fight for horizontal space.
function getStopPoints(count: number): StopPoint[] {
  if (count <= 3) {
    return spread(count, 22, 78).map((x, index) => ({
      x,
      y: count === 3 && index === 1 ? 40 : 46,
    }))
  }

  const topCount = Math.ceil(count / 2)
  const bottomCount = count - topCount
  const topMargins: [number, number] =
    topCount === 2 ? [28, 72] : topCount === 3 ? [16, 84] : [12, 88]
  const bottomMargins: [number, number] =
    bottomCount === 2 ? [30, 70] : bottomCount === 3 ? [18, 82] : [14, 86]

  const topRow = spread(topCount, ...topMargins).map((x) => ({ x, y: 34 }))
  const bottomRow = spread(bottomCount, ...bottomMargins)
    .reverse()
    .map((x) => ({ x, y: 68 }))

  return [...topRow, ...bottomRow]
}

// A soft S-curve through every stop. Horizontal control points keep the route
// calm rather than looping back over itself.
function buildRoute(points: StopPoint[]): string {
  if (points.length === 0) return ''
  if (points.length === 1) {
    return `M ${points[0].x} ${points[0].y}`
  }

  let path = `M ${points[0].x} ${points[0].y}`
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1]
    const current = points[index]
    const midX = (previous.x + current.x) / 2
    path += ` C ${midX} ${previous.y}, ${midX} ${current.y}, ${current.x} ${current.y}`
  }
  return path
}

function coachNote(subject: SubjectSummary, weekMinutes: number): string {
  if (subject.daysSinceLast >= 7) {
    return `It has been ${subject.daysSinceLast} days since the last logged session here. Put a 25-minute recall block on the calendar before the trail goes cold.`
  }

  if (subject.averageConfidence <= 2.4) {
    return `Confidence sits at ${subject.averageConfidence.toFixed(
      1,
    )}/5. Pick one small topic, close the notes, and try to explain it out loud before rating it again.`
  }

  if (weekMinutes === 0) {
    return 'Nothing logged here in the last 7 days. It is a strong candidate for the next short block.'
  }

  if (subject.share < 0.12) {
    return `This stop holds ${Math.round(
      subject.share * 100,
    )}% of your logged time. A small top-up keeps the balance honest.`
  }

  return 'This stop looks steady. Protect it with a light retrieval session rather than a long reread.'
}

function ConfidenceDots({ value }: { value: number }) {
  const rounded = Math.round(value)
  return (
    <span className="map-node__dots" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((level) => (
        <span
          className={`map-node__dot ${level <= rounded ? 'is-filled' : ''}`}
          key={level}
        />
      ))}
    </span>
  )
}

function EmptyLandscape({ onAddSession }: { onAddSession: () => void }) {
  return (
    <section className="panel learning-map learning-map--empty">
      <div className="learning-map__empty">
        <div className="learning-map__empty-art" aria-hidden="true">
          <svg viewBox="0 0 180 150" focusable="false">
            <path
              d="M 20 112 C 48 72 70 106 92 68 C 112 34 136 62 158 30"
              fill="none"
              stroke="rgba(51, 85, 242, 0.38)"
              strokeWidth="2"
              strokeDasharray="5 8"
              strokeLinecap="round"
            />
          </svg>
          <span className="empty-stop empty-stop--one" />
          <span className="empty-stop empty-stop--two" />
          <span className="empty-stop empty-stop--three">
            <Plus size={16} />
          </span>
        </div>
        <div className="learning-map__empty-copy">
          <p className="card-kicker">No stops yet</p>
          <h3>Your revision landscape starts with one small session.</h3>
          <p>
            Log any subject and it becomes a stop on the map. Bubble size shows
            time, dots show confidence, and the dotted route suggests what to
            revise next.
          </p>
          <button
            type="button"
            className="btn btn--primary btn--small"
            onClick={onAddSession}
          >
            <Plus size={14} aria-hidden="true" /> Log first session
          </button>
        </div>
      </div>
    </section>
  )
}

export function LearningMap({
  sessions,
  metrics,
  onAddSession,
}: LearningMapProps) {
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const allSubjects = getSubjectBreakdown(sessions, metrics.today)

  if (allSubjects.length === 0) {
    return <EmptyLandscape onAddSession={() => onAddSession()} />
  }

  const visibleSubjects = allSubjects.slice(0, MAP_LIMIT)
  const route = [...visibleSubjects].sort(revisionPriority)
  const selected =
    route.find((subject) => subject.key === selectedKey) ?? route[0]
  const selectedIndex = route.findIndex(
    (subject) => subject.key === selected.key,
  )
  const weekSubject = metrics.subjectBreakdown.find(
    (subject) => subject.key === selected.key,
  )
  const weekMinutes = weekSubject?.minutes ?? 0
  const points = getStopPoints(route.length)
  const maxMinutes = Math.max(
    ...route.map((subject) => subject.minutes),
    1,
  )
  const routePath = buildRoute(points)
  const hiddenCount = allSubjects.length - visibleSubjects.length

  return (
    <section className="panel learning-map">
      <div className="learning-map__body">
        <div className="learning-map__canvas-wrap">
          <div
            className="learning-map__canvas"
            role="group"
            aria-label="Revision landscape: subjects plotted by time, confidence and suggested revision order"
          >
          <svg
            className="learning-map__shapes"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            focusable="false"
            aria-hidden="true"
          >
            <path
              className="map-shape map-shape--sun"
              d="M -10 70 C 8 56 24 74 42 64 S 70 46 88 58 S 106 52 110 60 L 110 110 L -10 110 Z"
            />
            <path
              className="map-shape map-shape--blue"
              d="M -10 88 C 12 74 30 94 52 82 S 82 70 110 88 L 110 110 L -10 110 Z"
            />
            <path
              className="map-shape map-shape--line"
              d="M -5 66 C 12 52 26 68 44 60 S 74 42 92 54 S 106 50 108 56"
            />
          </svg>

          <span className="map-mark map-mark--one" aria-hidden="true">
            +
          </span>
          <span className="map-mark map-mark--two" aria-hidden="true">
            +
          </span>

          <svg
            className="learning-map__routes"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            focusable="false"
            aria-hidden="true"
          >
            <path
              className="map-route map-route--halo"
              d={routePath}
              vectorEffect="non-scaling-stroke"
            />
            <path
              className="map-route map-route--line"
              d={routePath}
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          {route.map((subject, index) => {
            const point = points[index]
            const size = 56 + Math.round((subject.minutes / maxMinutes) * 18)
            const isSelected = subject.key === selected.key
            const isStart = index === 0
            const style = {
              '--x': point.x,
              '--y': point.y,
              '--size': size,
              '--node-color': subject.color,
            } as CSSProperties

            return (
              <button
                type="button"
                className={`map-node ${isSelected ? 'is-selected' : ''} ${
                  isStart ? 'is-start' : ''
                }`}
                key={subject.key}
                style={style}
                onClick={() => setSelectedKey(subject.key)}
                aria-pressed={isSelected}
                aria-label={`${subject.name}: ${formatDuration(
                  subject.minutes,
                )} logged, average confidence ${subject.averageConfidence.toFixed(
                  1,
                )} out of 5${isStart ? ', suggested starting point' : ''}`}
              >
                <span className="map-node__disc" aria-hidden="true">
                  <SubjectGlyph name={subject.name} />
                </span>
                {isStart ? (
                  <span className="map-node__star" aria-hidden="true">
                    <Sparkles size={11} />
                  </span>
                ) : null}
                <span className="map-node__label">
                  <span className="map-node__tag">
                    {isStart
                      ? 'Start here'
                      : `Stop ${String(index + 1).padStart(2, '0')}`}
                  </span>
                  <strong>{subject.name}</strong>
                  <span className="map-node__meta">
                    {formatDuration(subject.minutes)}
                    <ConfidenceDots value={subject.averageConfidence} />
                  </span>
                </span>
              </button>
            )
          })}
          </div>
        </div>

        <aside
          className="map-detail"
          style={{ '--accent': selected.color } as CSSProperties}
          aria-live="polite"
        >
          <div className="map-detail__head">
            <span className="map-detail__avatar" aria-hidden="true">
              <SubjectGlyph name={selected.name} />
            </span>
            <div>
              <p className="map-detail__kicker">
                {selectedIndex === 0
                  ? 'Start here'
                  : `Stop ${String(selectedIndex + 1).padStart(2, '0')} of ${
                      route.length
                    }`}
              </p>
              <h3>{selected.name}</h3>
            </div>
          </div>

          <div className="map-detail__confidence">
            <span>Average confidence</span>
            <strong>
              {selected.averageConfidence.toFixed(1)}
              <small>/5</small>
            </strong>
            <ConfidenceMeter value={Math.round(selected.averageConfidence)} />
          </div>

          <dl className="map-detail__stats">
            <div>
              <dt>All time</dt>
              <dd>{formatDuration(selected.minutes)}</dd>
            </div>
            <div>
              <dt>This week</dt>
              <dd>{weekMinutes > 0 ? formatDuration(weekMinutes) : '—'}</dd>
            </div>
            <div>
              <dt>Last studied</dt>
              <dd>
                {selected.daysSinceLast === 0
                  ? 'Today'
                  : selected.daysSinceLast === 1
                    ? 'Yesterday'
                    : `${selected.daysSinceLast} days ago`}
              </dd>
            </div>
            <div>
              <dt>Map share</dt>
              <dd>{Math.round(selected.share * 100)}%</dd>
            </div>
          </dl>

          <div className="map-detail__note">
            <span>Coach note</span>
            <p>{coachNote(selected, weekMinutes)}</p>
          </div>

          <div className="map-detail__actions">
            <button
              type="button"
              className="btn btn--primary btn--small"
              onClick={() => onAddSession(selected.name)}
            >
              <Plus size={14} aria-hidden="true" /> Log {selected.name}
            </button>
          </div>
        </aside>
      </div>

      <div className="learning-map__legend" aria-label="How to read the map">
        <span>
          <i className="legend-bubble" aria-hidden="true" /> Bubble size = time
          logged
        </span>
        <span>
          <i className="legend-dots" aria-hidden="true" /> Dots = average
          confidence
        </span>
        <span>
          <i className="legend-route" aria-hidden="true" /> Dotted route =
          suggested revision order
        </span>
        {hiddenCount > 0 ? (
          <span className="legend-note">
            Showing the {MAP_LIMIT} most-studied subjects
          </span>
        ) : null}
      </div>
    </section>
  )
}
