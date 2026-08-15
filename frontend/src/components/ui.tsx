import { useEffect, useRef, useState, type ReactNode } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle2, AlertCircle, Info, Loader2, X } from 'lucide-react'
import { clsx } from 'clsx'
import { useApp } from '@/lib/store'

export function Logo({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`lg-${size}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#A855F7" />
          <stop offset="1" stopColor="#06B6D4" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="#0D0F12" />
      <rect x="3" y="3" width="58" height="58" rx="14" fill="none" stroke={`url(#lg-${size})`} strokeWidth="2.5" />
      <path d="M18 20h28v6H18zM18 30h20v6H18zM18 40h26v4H18z" fill={`url(#lg-${size})`} />
      <circle cx="48" cy="48" r="7" fill="#22D3EE" />
    </svg>
  )
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={clsx('flex items-center gap-2.5', className)}>
      <Logo size={30} />
      <span className="text-lg font-extrabold tracking-tight text-text">
        Invoi<span className="text-gradient">Scan</span>
        <span className="text-[11px] font-semibold text-muted align-super">.ai</span>
      </span>
    </span>
  )
}

// Scroll reveal wrapper (respects reduced motion)
export function Reveal({
  children,
  delay = 0,
  className,
  as: Tag = 'div',
}: {
  children: ReactNode
  delay?: number
  className?: string
  as?: 'div' | 'section' | 'li' | 'span'
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      setVisible(true)
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true)
          io.disconnect()
        }
      },
      { threshold: 0.12 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={clsx('reveal', visible && 'is-visible', className)}
      data-tag={Tag}
    >
      {children}
    </div>
  )
}

// KPI count-up on viewport
export function CountUp({
  value,
  format = (n: number) => n.toLocaleString(),
  duration = 1200,
  className,
}: {
  value: number
  format?: (n: number) => string
  duration?: number
  className?: string
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const [display, setDisplay] = useState(0)
  const [done, setDone] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          io.disconnect()
          const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
          if (reduced) {
            setDisplay(value)
            setDone(true)
            return
          }
          const start = performance.now()
          const tick = (now: number) => {
            const p = Math.min(1, (now - start) / duration)
            const eased = 1 - Math.pow(1 - p, 3)
            setDisplay(value * eased)
            if (p < 1) requestAnimationFrame(tick)
            else setDone(true)
          }
          requestAnimationFrame(tick)
        }
      },
      { threshold: 0.4 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [value, duration])
  return (
    <span ref={ref} className={className} aria-label={format(value)}>
      {format(display)}
      {done && <span className="sr-only">done</span>}
    </span>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('skeleton', className)} aria-hidden="true" />
}

export function Spinner({ className, size = 20 }: { className?: string; size?: number }) {
  return <Loader2 size={size} className={clsx('animate-spin text-accent-bright', className)} aria-hidden="true" />
}

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode
  tone?: 'neutral' | 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'muted'
  className?: string
}) {
  const tones: Record<string, string> = {
    neutral: 'bg-white/[0.07] text-text border-white/10',
    primary: 'bg-primary/15 text-primary-bright border-primary/30',
    accent: 'bg-accent/15 text-accent-bright border-accent/30',
    success: 'bg-success/15 text-success border-success/30',
    warning: 'bg-warning/15 text-warning border-warning/30',
    danger: 'bg-danger/15 text-danger border-danger/30',
    muted: 'bg-white/[0.04] text-muted border-white/10',
  }
  return (
    <span className={clsx('badge border', tones[tone], className)}>{children}</span>
  )
}

export function Progress({ value, className }: { value: number; className?: string }) {
  return (
    <div className={clsx('h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]', className)}>
      <motion.div
        className="h-full rounded-full bg-brand-gradient"
        initial={{ width: 0 }}
        animate={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
      />
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-white/10 bg-white/[0.02] px-6 py-12 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary-bright">{icon}</div>
      <h3 className="text-base font-semibold text-text">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Modal({
  open,
  onClose,
  children,
  title,
  maxWidth = 'max-w-md',
}: {
  open: boolean
  onClose: () => void
  children: ReactNode
  title?: string
  maxWidth?: string
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center p-4 sm:items-center">
          <motion.div
            className="modal-backdrop absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={clsx('modal-pop glass relative w-full rounded-md p-6 shadow-glass', maxWidth)}
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
          >
            {title && (
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-bold text-text">{title}</h3>
                <button onClick={onClose} className="rounded-full p-1.5 text-muted transition-colors hover:bg-white/10 hover:text-text" aria-label="Close dialog">
                  <X size={18} />
                </button>
              </div>
            )}
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

export function Toaster() {
  const toast = useApp((s) => s.toast)
  return (
    <div className="pointer-events-none fixed bottom-6 left-1/2 z-[90] -translate-x-1/2">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            className="toast-in flex items-center gap-2.5 rounded-md border border-white/10 bg-ink-raised px-4 py-3 text-sm font-medium text-text shadow-glass"
          >
            {toast.kind === 'success' && <CheckCircle2 size={18} className="text-success" />}
            {toast.kind === 'error' && <AlertCircle size={18} className="text-danger" />}
            {toast.kind === 'info' && <Info size={18} className="text-accent-bright" />}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function LoadingScreen({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
      <div className="relative">
        <div className="absolute inset-0 rounded-full bg-primary/30 blur-lg animate-pulse" />
        <Spinner size={36} />
      </div>
      <p className="text-sm text-muted">{label}…</p>
    </div>
  )
}

export function Avatar({ name, size = 34 }: { name: string; size?: number }) {
  const initial = name.split(/\s+/).map((w) => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase() || '?'
  return (
    <span
      className="inline-flex items-center justify-center rounded-full bg-brand-gradient font-bold text-white"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      aria-hidden="true"
    >
      {initial}
    </span>
  )
}
