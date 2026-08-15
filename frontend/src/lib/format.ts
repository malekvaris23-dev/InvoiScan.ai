import type { MetaInfo } from './types'

export function formatMoney(amount: number | undefined, currency = 'USD'): string {
  if (amount === undefined || amount === null || Number.isNaN(amount)) return '—'
  const symbols: Record<string, string> = { USD: '$', EUR: '€', GBP: '£', INR: '₹', JPY: '¥', AUD: 'A$', CAD: 'C$' }
  const symbol = symbols[currency] || `${currency} `
  const isNegative = amount < 0
  const abs = Math.abs(amount)
  const fixed = abs >= 1000 ? abs.toLocaleString(undefined, { maximumFractionDigits: 2, minimumFractionDigits: 2 }) : abs.toFixed(2)
  return `${isNegative ? '-' : ''}${symbol}${fixed}`
}

export function formatDate(ts: number | string | undefined, opts?: Intl.DateTimeFormatOptions): string {
  if (!ts) return '—'
  const d = typeof ts === 'string' ? new Date(ts) : new Date(ts)
  if (Number.isNaN(d.getTime())) return String(ts)
  return d.toLocaleDateString(undefined, opts || { month: 'short', day: 'numeric', year: 'numeric' })
}

export function formatDateTime(ts: number): string {
  const d = new Date(ts)
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

export function timeAgo(ts: number): string {
  const diff = Date.now() - ts
  const s = Math.floor(diff / 1000)
  if (s < 5) return 'just now'
  if (s < 60) return `${s}s ago`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 30) return `${d}d ago`
  return formatDate(ts)
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')
}

export function pct(n: number): string {
  return `${Math.round(n * 100)}%`
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, ms)
  const days = Math.floor(total / 86400000)
  const hours = Math.floor((total % 86400000) / 3600000)
  const mins = Math.floor((total % 3600000) / 60000)
  const secs = Math.floor((total % 60000) / 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${days}d ${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`
}

export function planLabel(plan: string): string {
  return { free: 'Free', daypass: 'Day Pass', '14day': '14-Day', monthly: 'Monthly Pro' }[plan] || plan
}

export function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function currencySymbol(meta: MetaInfo | null, currency = 'USD'): string {
  void meta
  const symbols: Record<string, string> = { USD: '$', EUR: '€', GBP: '£', INR: '₹', JPY: '¥', AUD: 'A$', CAD: 'C$' }
  return symbols[currency] || currency
}
