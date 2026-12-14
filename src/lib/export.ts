import { todayKey } from './date'
import type { Theme } from './theme'
import type { PersistedState } from './types'

/**
 * Download a plain JSON backup of everything HELIOS keeps in this browser.
 * The export intentionally contains only the user's own study log, settings
 * and appearance choice.
 */
export function downloadStudyLog(state: PersistedState, theme: Theme): void {
  const payload = {
    app: 'HELIOS',
    version: 1,
    exportedAt: new Date().toISOString(),
    theme,
    settings: state.settings,
    sessions: state.sessions,
  }

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `helios-${todayKey()}.json`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}
