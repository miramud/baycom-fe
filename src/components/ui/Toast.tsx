'use client'

import { useState, createContext, useContext, ReactNode } from 'react'
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react'

type ToastType = 'success' | 'error' | 'warning' | 'info'

interface Toast {
  id: string
  type: ToastType
  title: string
  message?: string
  duration?: number
}

interface ToastContextType {
  toasts: Toast[]
  addToast: (toast: Omit<Toast, 'id'>) => void
  removeToast: (id: string) => void
}

const ToastContext = createContext<ToastContextType | undefined>(undefined)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const addToast = (toast: Omit<Toast, 'id'>) => {
    const id = Math.random().toString(36).substr(2, 9)
    setToasts((prev) => [...prev, { ...toast, id }])
    const duration = toast.duration || 5000
    setTimeout(() => removeToast(id), duration)
  }

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
      {children}
      <ToastContainer />
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used within a ToastProvider')
  return context
}

function ToastContainer() {
  const { toasts, removeToast } = useToast()

  const icons = {
    success: <CheckCircle className="w-5 h-5 text-green-500 shrink-0" />,
    error: <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />,
    warning: <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />,
    info: <Info className="w-5 h-5 text-blue-500 shrink-0" />,
  }

  const styles = {
    success: 'bg-white border-green-200 before:bg-green-500',
    error: 'bg-white border-red-200 before:bg-red-500',
    warning: 'bg-white border-amber-200 before:bg-amber-500',
    info: 'bg-white border-blue-200 before:bg-blue-500',
  }

  return (
    <div className="fixed top-5 right-5 z-[100] space-y-3 w-[380px] max-w-[calc(100vw-2.5rem)]">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`relative flex items-start gap-3.5 px-5 py-4 rounded-xl border shadow-lg ring-1 ring-black/[0.03] overflow-hidden animate-toast-in before:absolute before:left-0 before:top-0 before:bottom-0 before:w-1 before:rounded-l-xl ${styles[toast.type]}`}
        >
          <div className="mt-0.5">{icons[toast.type]}</div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-gray-900 text-[0.9375rem] leading-tight">{toast.title}</p>
            {toast.message && <p className="text-sm text-gray-500 mt-1.5 leading-relaxed">{toast.message}</p>}
          </div>
          <button onClick={() => removeToast(toast.id)} className="mt-0.5 p-1 text-gray-300 hover:text-gray-500 hover:bg-gray-100 rounded-full transition-all cursor-pointer shrink-0">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  )
}

let toastFn: ((toast: Omit<Toast, 'id'>) => void) | null = null

export function setToastFunction(fn: (toast: Omit<Toast, 'id'>) => void) {
  toastFn = fn
}

export function toast(options: Omit<Toast, 'id'>) {
  if (toastFn) toastFn(options)
}
