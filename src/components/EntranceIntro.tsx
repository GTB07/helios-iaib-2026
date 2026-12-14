import {
  useCallback,
  useEffect,
  useRef,
  type CSSProperties,
} from 'react'

const WORDMARK = ['h', 'e', 'l', 'i', 'o', 's']
const INTRO_DURATION = 3320
const DAY_LABELS = ['FRI', 'SAT', 'SUN', 'MON', 'TUE', 'WED', 'THU']
const DAY_COLORS = [
  'var(--green)',
  'var(--coral)',
  'var(--cobalt)',
  'var(--green)',
  'var(--cobalt)',
  'var(--coral)',
  'var(--green)',
]
const DAY_ANGLES = [200, 223.34, 246.67, 270, 293.33, 316.66, 340]

const ORBIT = { cx: 600, cy: 336, rx: 540, ry: 246 }

function pointOnOrbit(angle: number, rx = ORBIT.rx, ry = ORBIT.ry) {
  const radians = (angle * Math.PI) / 180
  return {
    x: ORBIT.cx + rx * Math.cos(radians),
    y: ORBIT.cy + ry * Math.sin(radians),
  }
}

function archPath(rx: number, ry: number, start: number, end: number) {
  const from = pointOnOrbit(start, rx, ry)
  const to = pointOnOrbit(end, rx, ry)
  return `M${from.x.toFixed(1)} ${from.y.toFixed(1)}A${rx} ${ry} 0 0 1 ${to.x.toFixed(1)} ${to.y.toFixed(1)}`
}

const DAYS = DAY_ANGLES.map((angle, index) => ({
  ...pointOnOrbit(angle),
  label: DAY_LABELS[index],
  color: DAY_COLORS[index],
}))

const ARCH = archPath(ORBIT.rx, ORBIT.ry, DAY_ANGLES[0], DAY_ANGLES[6])
const ECHO_ARCH = archPath(430, 184, 211, 329)

const MOTES = Array.from({ length: 16 }, (_, index) => ({
  left: `${(index * 37 + 9) % 94}%`,
  top: `${(index * 53 + 13) % 86}%`,
  size: `${2 + (index % 3)}px`,
  delay: `${620 + index * 73}ms`,
  duration: `${2.6 + (index % 4) * 0.5}s`,
}))

const SPARKS = [
  { left: '34%', top: '52%', color: 'var(--cobalt)', delay: '1240ms' },
  { left: '66%', top: '52%', color: 'var(--green)', delay: '1360ms' },
  { left: '57%', top: '30%', color: 'var(--coral)', delay: '1480ms' },
  { left: '38%', top: '69%', color: 'var(--green)', delay: '1600ms' },
  { left: '64%', top: '70%', color: 'var(--cobalt)', delay: '1720ms' },
]

interface EntranceIntroProps {
  onDone: () => void
}

export function EntranceIntro({ onDone }: EntranceIntroProps) {
  const timerRef = useRef<number | null>(null)
  const curtainRef = useRef<HTMLDivElement>(null)

  const finish = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    onDone()
  }, [onDone])

  useEffect(() => {
    timerRef.current = window.setTimeout(finish, INTRO_DURATION)

    function stopScroll(event: Event) {
      event.preventDefault()
    }

    window.addEventListener('keydown', finish)
    window.addEventListener('wheel', stopScroll, { passive: false })
    window.addEventListener('touchmove', stopScroll, { passive: false })

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
        timerRef.current = null
      }
      window.removeEventListener('keydown', finish)
      window.removeEventListener('wheel', stopScroll)
      window.removeEventListener('touchmove', stopScroll)
    }
  }, [finish])

  useEffect(() => {
    const curtain = curtainRef.current
    if (!curtain) return

    let frame = 0

    function setPointer(x: number, y: number) {
      curtain?.style.setProperty('--pointer-x', x.toFixed(3))
      curtain?.style.setProperty('--pointer-y', y.toFixed(3))
    }

    function handleMove(event: PointerEvent) {
      if (event.pointerType === 'touch') return
      const x = (event.clientX / window.innerWidth - 0.5) * 2
      const y = (event.clientY / window.innerHeight - 0.5) * 2
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => setPointer(x, y))
    }

    function handleLeave() {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => setPointer(0, 0))
    }

    window.addEventListener('pointermove', handleMove)
    window.addEventListener('blur', handleLeave)
    document.documentElement.addEventListener('mouseleave', handleLeave)

    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('blur', handleLeave)
      document.documentElement.removeEventListener('mouseleave', handleLeave)
    }
  }, [])

  return (
    <div
      ref={curtainRef}
      className="intro-curtain"
      aria-hidden="true"
      onClick={finish}
    >
      <span className="intro-sky" />
      <span className="intro-ambient" />
      <span className="intro-grid" />
      <span className="intro-grain" />
      <span className="intro-vignette" />
      <span className="intro-flare" />

      <div className="intro-camera">
        <div className="intro-world">
          <div className="intro-stage">
            <div className="intro-scene">
              <div className="intro-tilt">
                <svg
                  className="intro-map"
                  viewBox="0 0 1200 620"
                  preserveAspectRatio="none"
                  focusable="false"
                >
                  <ellipse
                    className="intro-ring intro-ring--outer"
                    cx="600"
                    cy="336"
                    rx="500"
                    ry="190"
                    pathLength="1"
                  />
                  <ellipse
                    className="intro-ring intro-ring--inner"
                    cx="600"
                    cy="336"
                    rx="352"
                    ry="132"
                    pathLength="1"
                    transform="rotate(-8 600 336)"
                  />
                  <path
                    className="intro-arch-echo"
                    d={ECHO_ARCH}
                    pathLength="1"
                  />
                  <path className="intro-arch" d={ARCH} pathLength="1" />
                  <path className="intro-tracer" d={ARCH} pathLength="1" />
                </svg>

                <div className="intro-sun">
                  <span className="intro-sun__bloom" />
                  <span className="intro-sun__rays" />
                  <span className="intro-sun__disc" />
                  <span className="intro-sun__sheen" />
                </div>

                <div className="intro-days">
                  {DAYS.map((day, index) => (
                    <div
                      key={day.label}
                      className="intro-day"
                      style={
                        {
                          left: `${(day.x / 1200) * 100}%`,
                          top: `${(day.y / 620) * 100}%`,
                          '--accent': day.color,
                          '--day-delay': `${540 + index * 150}ms`,
                        } as CSSProperties
                      }
                    >
                      <span className="intro-day__pulse" />
                      <span className="intro-day__dot" />
                      <span className="intro-day__label">{day.label}</span>
                    </div>
                  ))}
                </div>

                <div className="intro-sparks" aria-hidden="true">
                  {SPARKS.map((spark) => (
                    <span
                      key={`${spark.left}-${spark.top}`}
                      className="intro-spark"
                      style={
                        {
                          left: spark.left,
                          top: spark.top,
                          '--spark': spark.color,
                          '--spark-delay': spark.delay,
                        } as CSSProperties
                      }
                    />
                  ))}
                </div>

                <div className="intro-motes">
                  {MOTES.map((mote, index) => (
                    <span
                      key={index}
                      className="intro-mote"
                      style={
                        {
                          left: mote.left,
                          top: mote.top,
                          width: mote.size,
                          height: mote.size,
                          animationDelay: mote.delay,
                          animationDuration: mote.duration,
                        } as CSSProperties
                      }
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="intro-title-row">
              <div className="intro-word-mask">
                <div className="intro-word">
                  {WORDMARK.map((letter, index) => (
                    <span
                      key={`${letter}-${index}`}
                      className="intro-letter"
                      style={{ animationDelay: `${880 + index * 48}ms` }}
                    >
                      {letter}
                    </span>
                  ))}
                  <span
                    className="intro-word__dot"
                    style={{ animationDelay: `${880 + WORDMARK.length * 48}ms` }}
                  >
                    .
                  </span>
                </div>
              </div>

              <div className="intro-tagline-wrap">
                <span className="intro-tagline__line" />
                <p className="intro-tagline">Your week, mapped.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="intro-skip">
        <span className="intro-skip__dot" />
        Click or tap to skip
      </div>
    </div>
  )
}
