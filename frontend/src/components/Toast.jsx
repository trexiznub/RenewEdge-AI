import { createContext, useCallback, useContext, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react'

const ToastContext = createContext(() => {})
const ICONS = { success: CheckCircle2, error: AlertTriangle, info: Info }
const TONES = { success: 'text-emerald border-emerald/30', error: 'text-danger border-danger/30', info: 'text-brand border-brand/30' }

export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const push = useCallback((message, type = 'success') => {
    const id = Math.random().toString(36).slice(2)
    setItems((l) => [...l, { id, message, type }])
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), 4200)
  }, [])
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="fixed bottom-5 right-5 z-[3000] flex w-[min(92vw,360px)] flex-col gap-2" role="status" aria-live="polite">
        <AnimatePresence>
          {items.map((t) => {
            const Icon = ICONS[t.type]
            return (
              <motion.div key={t.id} layout initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }}
                className={`flex items-start gap-3 rounded-xl border bg-panel2 px-4 py-3 text-sm text-ink shadow-card ${TONES[t.type]}`}>
                <Icon className="mt-0.5 h-4 w-4 shrink-0" /> <span className="text-ink">{t.message}</span>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
