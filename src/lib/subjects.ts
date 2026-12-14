export const DEFAULT_SUBJECTS = [
  'Mathematics',
  'Science',
  'English',
  'History',
  'Computer Science',
  'Physics',
  'Chemistry',
  'Biology',
  'Economics',
  'Geography',
  'Hindi',
] as const

const KNOWN_SUBJECTS = new Map(
  DEFAULT_SUBJECTS.map((subject) => [subject.toLowerCase(), subject]),
)

// Saturated, friendly colours with enough weight to stay legible against white.
const SUBJECT_COLORS: Record<string, string> = {
  mathematics: '#3155f0',
  science: '#0e9f6e',
  english: '#d94a2b',
  history: '#a86b00',
  'computer science': '#7c3aed',
  physics: '#08748c',
  chemistry: '#bb2665',
  biology: '#4d7c0f',
  economics: '#a85a00',
  geography: '#0f766e',
  hindi: '#8b3dff',
}

const FALLBACK_COLORS = [
  '#3155f0',
  '#0e9f6e',
  '#d94a2b',
  '#a86b00',
  '#7c3aed',
  '#08748c',
  '#bb2665',
  '#4d7c0f',
]

export function normalizeSubject(subject: string): string {
  const cleaned = subject.trim().replace(/\s+/g, ' ')
  const known = KNOWN_SUBJECTS.get(cleaned.toLowerCase())
  if (known) return known
  if (!cleaned) return ''
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
}

export function subjectKey(subject: string): string {
  return normalizeSubject(subject).toLowerCase()
}

export function subjectColor(subject: string): string {
  const key = subjectKey(subject)
  if (SUBJECT_COLORS[key]) return SUBJECT_COLORS[key]

  let hash = 0
  for (let index = 0; index < key.length; index += 1) {
    hash = (hash * 31 + key.charCodeAt(index)) >>> 0
  }
  return FALLBACK_COLORS[hash % FALLBACK_COLORS.length]
}

export function subjectInitials(subject: string): string {
  const parts = subject.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '--'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}
