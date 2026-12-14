export const INTRO_STORAGE_KEY = 'helios:intro:v1'

let seenInMemory = false

export function shouldPlayIntro(): boolean {
  if (seenInMemory) return false
  if (typeof window === 'undefined') return false
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return false
  }

  try {
    return window.sessionStorage.getItem(INTRO_STORAGE_KEY) !== '1'
  } catch {
    // If storage is blocked, still give the entrance a chance once per load.
    return true
  }
}

export function markIntroSeen(): void {
  seenInMemory = true
  try {
    window.sessionStorage.setItem(INTRO_STORAGE_KEY, '1')
  } catch {
    // The in-memory flag still prevents repeats within this page session.
  }
}
