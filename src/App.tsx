import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  BrainCircuit,
  CalendarDays,
  Database,
  Download,
  Eraser,
  LayoutDashboard,
  LockKeyhole,
  Moon,
  Plus,
  Settings2,
  Sun,
  Trash2,
} from 'lucide-react'
import { Coach } from './components/Coach'
import { Dashboard } from './components/Dashboard'
import { EntranceIntro } from './components/EntranceIntro'
import { Modal } from './components/Modal'
import { Records } from './components/Records'
import { SessionForm } from './components/SessionForm'
import { SettingsModal } from './components/SettingsModal'
import { Toast, type ToastMessage } from './components/Toast'
import { createDemoState, createPersonalState } from './lib/demo'
import { formatLongDate, todayKey } from './lib/date'
import { downloadStudyLog } from './lib/export'
import { markIntroSeen, shouldPlayIntro } from './lib/intro'
import {
  getDashboardMetrics,
  getExamCountdown,
  type DashboardMetrics,
} from './lib/metrics'
import { createId, loadState, saveState } from './lib/storage'
import {
  applyTheme,
  getInitialTheme,
  saveTheme,
  type Theme,
} from './lib/theme'
import type {
  PersistedState,
  SessionDraft,
  Settings,
  StudySession,
  ViewName,
} from './lib/types'

const NAV_ITEMS: Array<{
  id: ViewName
  label: string
  shortLabel: string
  icon: typeof LayoutDashboard
}> = [
  {
    id: 'overview',
    label: 'This week',
    shortLabel: 'Home',
    icon: LayoutDashboard,
  },
  { id: 'records', label: 'Study log', shortLabel: 'Log', icon: Database },
  { id: 'coach', label: 'Coach', shortLabel: 'Coach', icon: BrainCircuit },
]

const VIEW_LABELS: Record<ViewName, string> = {
  overview: 'Your week, mapped',
  records: 'Study log',
  coach: 'Coach',
}

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 32 32" focusable="false">
        <circle cx="16" cy="13" r="5.8" fill="#ffd84d" />
        <path
          d="M16 3.4v2.3M7.4 6.7l1.7 1.7M24.6 6.7l-1.7 1.7M4 13h2.3M25.7 13H28"
          fill="none"
          stroke="#ffd84d"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M4.5 24.6c3.7-5.2 6.8-6.1 9.6-2.9 2.9 3.3 6.7 2.6 13.4-3.3"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="10" cy="24.2" r="1.9" fill="#17b26a" />
        <circle cx="26" cy="19.4" r="1.5" fill="#ffffff" />
      </svg>
    </span>
  )
}

function App() {
  const [state, setState] = useState<PersistedState>(() => {
    return loadState() ?? createDemoState()
  })
  const [view, setView] = useState<ViewName>('overview')
  const [formOpen, setFormOpen] = useState(false)
  const [editingSession, setEditingSession] = useState<StudySession | null>(null)
  const [formSubject, setFormSubject] = useState<string | undefined>(undefined)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<StudySession | null>(null)
  const [freshConfirmOpen, setFreshConfirmOpen] = useState(false)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const [storageError, setStorageError] = useState(false)
  const [theme, setTheme] = useState<Theme>(getInitialTheme)
  const [introOpen, setIntroOpen] = useState(shouldPlayIntro)
  const toastCounter = useRef(0)

  const today = todayKey()
  const metrics = useMemo<DashboardMetrics>(
    () => getDashboardMetrics(state.sessions, state.settings, today),
    [state.sessions, state.settings, today],
  )
  const exam = useMemo(
    () => getExamCountdown(state.settings, today),
    [state.settings, today],
  )

  const dismissToast = useCallback(() => setToast(null), [])

  useEffect(() => {
    const saved = saveState(state)
    // Persistence is an external system, so this is the one place a save failure
    // must be surfaced. The guard avoids an unnecessary feedback render.
    // oxlint-disable-next-line react/set-state-in-effect
    setStorageError(!saved)
  }, [state])

  useEffect(() => {
    document.title = `HELIOS — ${VIEW_LABELS[view]}`
  }, [view])

  useEffect(() => {
    applyTheme(theme)
    saveTheme(theme)
  }, [theme])

  useEffect(() => {
    if (introOpen) markIntroSeen()
  }, [introOpen])

  const closeIntro = useCallback(() => setIntroOpen(false), [])

  const toggleTheme = useCallback(() => {
    setTheme((current) => (current === 'light' ? 'dark' : 'light'))
  }, [])

  const showToast = useCallback((message: string, undo?: () => void) => {
    toastCounter.current += 1
    setToast({ id: toastCounter.current, message, undo })
  }, [])

  function navigate(nextView: ViewName) {
    setView(nextView)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function openAddSession() {
    setEditingSession(null)
    setFormSubject(undefined)
    setFormOpen(true)
  }

  function openAddSessionForSubject(subject?: string) {
    setEditingSession(null)
    setFormSubject(subject)
    setFormOpen(true)
  }

  function openEditSession(session: StudySession) {
    setEditingSession(session)
    setFormSubject(undefined)
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setEditingSession(null)
    setFormSubject(undefined)
  }

  function handleSaveSession(draft: SessionDraft) {
    const now = new Date().toISOString()

    if (editingSession) {
      setState((current) => ({
        ...current,
        sessions: current.sessions.map((session) =>
          session.id === editingSession.id
            ? { ...session, ...draft, updatedAt: now }
            : session,
        ),
      }))
      showToast('Session updated. Your dashboard just recalculated.')
    } else {
      const newSession: StudySession = {
        id: createId(),
        ...draft,
        createdAt: now,
        updatedAt: now,
      }
      setState((current) => ({
        ...current,
        sessions: [newSession, ...current.sessions],
      }))
      showToast('Session saved to this browser.')
    }

    closeForm()
  }

  function confirmDelete() {
    if (!deleteTarget) return
    const deletedSession = deleteTarget
    setState((current) => ({
      ...current,
      sessions: current.sessions.filter(
        (session) => session.id !== deletedSession.id,
      ),
    }))
    setDeleteTarget(null)
    showToast('Session deleted.', () => {
      setState((current) => ({
        ...current,
        sessions: [deletedSession, ...current.sessions],
      }))
    })
  }

  function handleSaveSettings(settings: Settings) {
    setState((current) => ({ ...current, settings }))
    setSettingsOpen(false)
    showToast('Settings saved. Targets recalculated.')
  }

  const handleExport = useCallback(() => {
    downloadStudyLog(state, theme)
    showToast('Study log downloaded as a JSON backup.')
  }, [state, theme, showToast])

  function loadDemoData() {
    setState(createDemoState())
    setSettingsOpen(false)
    setView('overview')
    setFreshConfirmOpen(false)
    showToast('A fresh fictional sample week is ready.')
  }

  function startFresh() {
    const weeklyGoalHours = state.settings.weeklyGoalHours
    setState(
      createPersonalState({
        weeklyGoalHours,
        examLabel: '',
        examDate: '',
      }),
    )
    setSettingsOpen(false)
    setFreshConfirmOpen(false)
    setView('overview')
    showToast('Fresh start. Log your first session.')
  }

  return (
    <div className="app-shell">
      {introOpen ? <EntranceIntro onDone={closeIntro} /> : null}

      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <header className="site-header">
        <div className="site-header__inner">
          <button
            type="button"
            className="brand"
            onClick={() => navigate('overview')}
            aria-label="HELIOS home"
          >
            <BrandMark />
            <span className="brand-lockup">
              <span className="brand-word">
                helios<span className="brand-word__dot">.</span>
              </span>
              <span className="brand-tagline">study almanac</span>
            </span>
          </button>

          <nav className="primary-nav" aria-label="Primary navigation">
            {NAV_ITEMS.map((item, index) => {
              const Icon = item.icon
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-tab ${view === item.id ? 'is-active' : ''}`}
                  onClick={() => navigate(item.id)}
                  aria-current={view === item.id ? 'page' : undefined}
                >
                  <span className="nav-tab__index" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <Icon size={15} strokeWidth={2} aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </nav>

          <div className="header-actions">
            <span className="header-date">
              <CalendarDays size={14} aria-hidden="true" />
              {formatLongDate(today)}
            </span>
            <button
              type="button"
              className="icon-button topbar__theme"
              onClick={toggleTheme}
              aria-label={`Switch to ${
                theme === 'light' ? 'dark' : 'light'
              } mode`}
              title={`Switch to ${
                theme === 'light' ? 'dark' : 'light'
              } mode`}
            >
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button
              type="button"
              className="icon-button topbar__settings"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open settings"
            >
              <Settings2 size={18} />
            </button>
            <button
              type="button"
              className="btn btn--primary topbar__add"
              onClick={openAddSession}
              aria-label="Log a study session"
            >
              <Plus size={16} aria-hidden="true" />
              <span>Log session</span>
            </button>
          </div>
        </div>
      </header>

      <div className="page-shell">
        {storageError ? (
          <div className="storage-warning" role="alert">
            Browser storage is unavailable. Changes will work for this tab, but
            will not persist after a refresh.
          </div>
        ) : null}

        {state.mode === 'demo' ? (
          <div className="demo-banner" role="status">
            <span className="demo-banner__tag">Sample week</span>
            <p>
              This is fictional data so you can try everything. Add, edit or
              delete freely.
            </p>
            <button
              type="button"
              className="demo-banner__action"
              onClick={() => setFreshConfirmOpen(true)}
            >
              Start fresh <Eraser size={13} aria-hidden="true" />
            </button>
          </div>
        ) : null}

        <main id="main-content" tabIndex={-1}>
          {view === 'overview' ? (
            <Dashboard
              sessions={state.sessions}
              metrics={metrics}
              exam={exam}
              onAddSession={openAddSession}
              onEditGoal={() => setSettingsOpen(true)}
              onViewRecords={() => navigate('records')}
              onViewCoach={() => navigate('coach')}
              onLoadDemo={loadDemoData}
            />
          ) : null}

          {view === 'records' ? (
            <Records
              sessions={state.sessions}
              today={today}
              onEdit={openEditSession}
              onDelete={setDeleteTarget}
              onAddSession={openAddSession}
            />
          ) : null}

          {view === 'coach' ? (
            <Coach
              metrics={metrics}
              sessions={state.sessions}
              exam={exam}
              onAddSession={openAddSessionForSubject}
              onViewRecords={() => navigate('records')}
            />
          ) : null}
        </main>

        <footer className="site-footer">
          <p>
            <LockKeyhole size={13} aria-hidden="true" />
            Saved only in this browser. No account, no server.
          </p>
          <div className="site-footer__actions">
            <button
              type="button"
              className="footer-link"
              onClick={toggleTheme}
              aria-label={`Switch to ${
                theme === 'light' ? 'dark' : 'light'
              } mode`}
            >
              {theme === 'light' ? (
                <Moon size={13} aria-hidden="true" />
              ) : (
                <Sun size={13} aria-hidden="true" />
              )}
              {theme === 'light' ? 'Dark mode' : 'Light mode'}
            </button>
            <button type="button" className="footer-link" onClick={handleExport}>
              <Download size={13} aria-hidden="true" />
              Download data
            </button>
            <button
              type="button"
              className="footer-link"
              onClick={() => setSettingsOpen(true)}
            >
              Settings
            </button>
          </div>
        </footer>
      </div>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              className={view === item.id ? 'is-active' : ''}
              onClick={() => navigate(item.id)}
              aria-current={view === item.id ? 'page' : undefined}
            >
              <Icon size={20} strokeWidth={1.9} aria-hidden="true" />
              <span>{item.shortLabel}</span>
            </button>
          )
        })}
        <button
          type="button"
          className={settingsOpen ? 'is-active' : ''}
          onClick={() => setSettingsOpen(true)}
        >
          <Settings2 size={20} strokeWidth={1.9} aria-hidden="true" />
          <span>Setup</span>
        </button>
      </nav>

      {formOpen ? (
        <Modal
          eyebrow={editingSession ? 'Edit record' : 'New record'}
          title={editingSession ? 'Edit this session' : 'Log a study session'}
          onClose={closeForm}
          className="modal-panel--form"
        >
          <SessionForm
            key={editingSession?.id ?? formSubject ?? 'new-session'}
            initial={editingSession}
            initialSubject={formSubject}
            today={today}
            onSave={handleSaveSession}
            onCancel={closeForm}
          />
        </Modal>
      ) : null}

      {settingsOpen ? (
        <SettingsModal
          key="settings"
          settings={state.settings}
          mode={state.mode}
          today={today}
          theme={theme}
          onThemeChange={setTheme}
          onClose={() => setSettingsOpen(false)}
          onSave={handleSaveSettings}
          onLoadDemo={loadDemoData}
          onStartFresh={startFresh}
          onExport={handleExport}
        />
      ) : null}

      {deleteTarget ? (
        <Modal
          eyebrow="Delete record"
          title="Remove this session?"
          onClose={() => setDeleteTarget(null)}
          className="modal-panel--confirm"
        >
          <div className="confirm-body">
            <span className="confirm-icon">
              <Trash2 size={22} />
            </span>
            <p>
              <strong>{deleteTarget.subject}</strong> ·{' '}
              {formatLongDate(deleteTarget.date)} · {deleteTarget.minutes} minutes
            </p>
            <p className="muted">
              The trail, chart, progress and alerts will update immediately. You
              can undo from the notification.
            </p>
          </div>
          <div className="form-actions">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setDeleteTarget(null)}
            >
              Keep record
            </button>
            <button
              type="button"
              className="btn btn--danger"
              onClick={confirmDelete}
            >
              <Trash2 size={15} /> Delete session
            </button>
          </div>
        </Modal>
      ) : null}

      {freshConfirmOpen ? (
        <Modal
          eyebrow="Reset workspace"
          title="Start with a clean log?"
          onClose={() => setFreshConfirmOpen(false)}
          className="modal-panel--confirm"
        >
          <div className="confirm-body">
            <span className="confirm-icon">
              <Eraser size={22} />
            </span>
            <p>
              This clears all {state.sessions.length} sample{' '}
              {state.sessions.length === 1 ? 'record' : 'records'} and switches
              off sample mode.
            </p>
            <p className="muted">
              Your weekly goal is kept. Everything stays in this browser.
            </p>
          </div>
          <div className="form-actions">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setFreshConfirmOpen(false)}
            >
              Keep sample
            </button>
            <button type="button" className="btn btn--primary" onClick={startFresh}>
              <Eraser size={15} /> Start fresh
            </button>
          </div>
        </Modal>
      ) : null}

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  )
}

export default App
