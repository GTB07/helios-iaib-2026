import { useEffect } from 'react'
import { Check, RotateCcw, X } from 'lucide-react'

export interface ToastMessage {
  id: number
  message: string
  undo?: () => void
}

interface ToastProps {
  toast: ToastMessage | null
  onDismiss: () => void
}

export function Toast({ toast, onDismiss }: ToastProps) {
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(onDismiss, toast.undo ? 6500 : 4000)
    return () => window.clearTimeout(timer)
  }, [toast, onDismiss])

  if (!toast) return null

  return (
    <div className="toast" role="status" aria-live="polite">
      <span className="toast__icon">
        <Check size={14} strokeWidth={2.2} />
      </span>
      <span className="toast__message">{toast.message}</span>
      {toast.undo ? (
        <button
          type="button"
          className="toast__undo"
          onClick={() => {
            toast.undo?.()
            onDismiss()
          }}
        >
          <RotateCcw size={13} /> Undo
        </button>
      ) : null}
      <button
        type="button"
        className="toast__close"
        onClick={onDismiss}
        aria-label="Dismiss notification"
      >
        <X size={14} />
      </button>
    </div>
  )
}
