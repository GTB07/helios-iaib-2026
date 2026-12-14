interface ConfidenceMeterProps {
  value: number
  showLabel?: boolean
  compact?: boolean
}

function confidenceTone(value: number): string {
  if (value <= 1) return 'critical'
  if (value === 2) return 'low'
  if (value === 3) return 'medium'
  if (value === 4) return 'good'
  return 'high'
}

export function ConfidenceMeter({
  value,
  showLabel = false,
  compact = false,
}: ConfidenceMeterProps) {
  const safeValue = Math.min(5, Math.max(0, Math.round(value)))

  return (
    <span
      className={`confidence confidence--${confidenceTone(safeValue)} ${
        compact ? 'confidence--compact' : ''
      }`}
      aria-label={`Confidence ${safeValue} out of 5`}
    >
      <span className="confidence__bars" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((level) => (
          <span
            className={`confidence__bar ${
              level <= safeValue ? 'is-filled' : ''
            }`}
            key={level}
          />
        ))}
      </span>
      {showLabel ? (
        <span className="confidence__label">
          {safeValue > 0 ? `${safeValue}/5` : '—'}
        </span>
      ) : null}
    </span>
  )
}
