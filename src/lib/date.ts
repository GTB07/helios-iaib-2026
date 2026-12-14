const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

export function toDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function todayKey(): string {
  return toDateKey(new Date())
}

export function parseDateKey(value: string): Date | null {
  const match = DATE_KEY_PATTERN.exec(value)
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day, 12, 0, 0, 0)

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null
  }

  return date
}

export function isValidDateKey(value: string): boolean {
  return parseDateKey(value) !== null
}

export function addDaysKey(key: string, days: number): string {
  const date = parseDateKey(key)
  if (!date) return key
  date.setDate(date.getDate() + days)
  return toDateKey(date)
}

export function daysBetween(fromKey: string, toKey: string): number {
  const from = parseDateKey(fromKey)
  const to = parseDateKey(toKey)
  if (!from || !to) return 0

  const fromUtc = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())
  const toUtc = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate())
  return Math.round((toUtc - fromUtc) / 86_400_000)
}

export function compareDateKeys(left: string, right: string): number {
  return left.localeCompare(right)
}

export function isWithinRange(
  dateKey: string,
  startKey: string,
  endKey: string,
): boolean {
  return dateKey >= startKey && dateKey <= endKey
}

export function getRollingWindow(today: string, days = 7) {
  return {
    start: addDaysKey(today, -(days - 1)),
    end: today,
  }
}

export function formatDate(
  key: string,
  options: Intl.DateTimeFormatOptions = {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  },
): string {
  const date = parseDateKey(key)
  if (!date) return key
  return new Intl.DateTimeFormat('en-GB', options).format(date)
}

export function formatShortDate(key: string): string {
  return formatDate(key, { day: '2-digit', month: 'short' })
}

export function formatLongDate(key: string): string {
  return formatDate(key, {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatRange(startKey: string, endKey: string): string {
  return `${formatShortDate(startKey)} — ${formatShortDate(endKey)}`
}

export function relativeDayLabel(key: string, today = todayKey()): string {
  const difference = daysBetween(key, today)
  if (difference === 0) return 'Today'
  if (difference === 1) return 'Yesterday'
  if (difference > 1) return `${difference} days ago`
  if (difference === -1) return 'Tomorrow'
  return `In ${Math.abs(difference)} days`
}

export function formatRelativeExam(key: string, today = todayKey()): string {
  const difference = daysBetween(today, key)
  if (difference === 0) return 'Today'
  if (difference === 1) return 'Tomorrow'
  return `In ${difference} days`
}
