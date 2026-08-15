import type { UserRecord } from './store.js'

export const PLANS = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    period: 'month',
    credits: 3,
    description: '3 monthly uses, basic templates, InvoiScan watermark.',
    features: ['3 credits / month', 'All 20 tools', 'Basic templates', 'InvoiScan watermark'],
  },
  {
    id: 'daypass',
    name: 'Day Pass',
    price: 3.99,
    period: 'once',
    originalPrice: 6.99,
    durationDays: 1,
    description: '24 hours of unlimited access to every tool. No watermark.',
    features: ['24h unlimited access', 'All 20 tools', 'No InvoiScan watermark', 'Priority OCR'],
  },
  {
    id: '14day',
    name: '14-Day',
    price: 19.99,
    period: 'once',
    originalPrice: 33.3,
    durationDays: 14,
    discountPct: 40,
    description: 'Two weeks of full access. Save 40% today.',
    features: ['14 days full access', 'All 20 tools', 'No watermark + branding', 'Bulk CSV + PDF utilities', 'Priority templates'],
  },
  {
    id: 'monthly',
    name: 'Monthly Pro',
    price: 32.99,
    period: 'month',
    originalPrice: 54.99,
    discountPct: 40,
    renews: true,
    description: 'Auto-renews every month. Unlimited everything. Zero watermark.',
    features: ['30 days auto-renew', 'Unlimited credits', 'All 20 tools', 'Priority OCR + multi-currency', 'Zero InvoiScan watermark', 'P&L dashboard'],
  },
]

export function planById(id: string) {
  return PLANS.find((p) => p.id === id)
}

// Honest, configurable countdown. Default: static mid-sale window that does not reset.
export function saleEndsAt(): number {
  const configured = process.env.SALE_ENDS_AT
  if (configured) {
    const t = new Date(configured).getTime()
    if (Number.isFinite(t)) return t
  }
  const now = Date.now()
  return now + 6 * 24 * 60 * 60 * 1000
}

export interface BillingState {
  configured: boolean
  plan: string
  planExpiresAt?: number
  planRenews?: boolean
}

export function billingState(user: UserRecord): BillingState {
  return {
    configured: Boolean(process.env.STRIPE_SECRET_KEY),
    plan: user.plan,
    planExpiresAt: user.planExpiresAt,
    planRenews: user.planRenews,
  }
}

export function applyPlan(user: UserRecord, planId: string, durationDays?: number, renews?: boolean): void {
  const plan = planById(planId)
  if (!plan) return
  const days = durationDays ?? (planId === 'daypass' ? 1 : planId === '14day' ? 14 : 30)
  user.plan = planId as UserRecord['plan']
  user.planStartedAt = Date.now()
  user.planExpiresAt = Date.now() + days * 24 * 60 * 60 * 1000
  user.planRenews = Boolean(renews)
}

export function expireCheck(user: UserRecord): void {
  if (user.plan !== 'free' && user.planExpiresAt && user.planExpiresAt < Date.now() && !user.planRenews) {
    user.plan = 'free'
    user.planExpiresAt = undefined
    user.planRenews = false
  }
}
