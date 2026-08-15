import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import { nanoid } from 'nanoid'
import { findUserByEmail, findUserById, upsertUser, type UserRecord } from './store.js'

const SESSION_SECRET = process.env.SESSION_SECRET || 'invoiscan-dev-secret-change-me'

export function hashPassword(plain: string): string {
  return bcrypt.hashSync(plain, 10)
}

export function verifyPassword(plain: string, hash: string): boolean {
  return bcrypt.compareSync(plain, hash)
}

export interface SessionPayload {
  uid: string
  exp: number
}

function sign(payload: SessionPayload): string {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url')
  return `${body}.${sig}`
}

function verify(token: string): SessionPayload | null {
  const [body, sig] = token.split('.')
  if (!body || !sig) return null
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url')
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString()) as SessionPayload
    if (typeof payload.exp !== 'number' || payload.exp < Date.now()) return null
    return payload
  } catch {
    return null
  }
}

export function createSession(userId: string): string {
  const payload: SessionPayload = { uid: userId, exp: Date.now() + 30 * 24 * 60 * 60 * 1000 }
  return sign(payload)
}

export function getAuthUser(token: string | undefined): UserRecord | null {
  if (!token) return null
  const payload = verify(token)
  if (!payload) return null
  return findUserById(payload.uid) || null
}

// Blocked disposable-ish domains (very conservative — never blocks gmail/yahoo/outlook).
const DISPOSABLE = new Set([
  'mailinator.com', 'yopmail.com', 'guerrillamail.com', 'sharklasers.com',
  '10minutemail.com', 'temp-mail.org', 'throwaway.email', 'maildrop.cc',
  'tempmail.com', 'getnada.com', 'fakeinbox.com', 'dispostable.com',
])

export function isDisposableEmail(email: string): boolean {
  const domain = email.split('@')[1]?.toLowerCase()
  return domain ? DISPOSABLE.has(domain) : false
}

export function getOrCreateUserForProvider(email: string, name: string, provider: 'local' | 'google' | 'supabase', passwordHash?: string): UserRecord {
  const existing = findUserByEmail(email)
  if (existing) {
    if (provider === 'google' && existing.provider === 'local') {
      existing.provider = 'google'
      existing.name = name || existing.name
      upsertUser(existing)
    }
    return existing
  }
  const now = Date.now()
  const period = creditPeriodKey(now)
  const user: UserRecord = {
    id: nanoid(12),
    email: email.toLowerCase(),
    name: name || email.split('@')[0],
    passwordHash,
    provider,
    createdAt: now,
    plan: 'free',
    creditsUsed: 0,
    creditsPeriod: period,
    processedInvoices: 0,
  }
  upsertUser(user)
  return user
}

const MS_DAY = 24 * 60 * 60 * 1000

// Credit period key: each account gets 3 credits per configured period (monthly by default).
export function creditPeriodKey(now = Date.now()): string {
  const d = new Date(now)
  return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}`
}

export function planStartOfPeriod(): number {
  const d = new Date()
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)
}

export function creditsRemaining(user: UserRecord): { used: number; remaining: number; limit: number; resetsAt: number } {
  const currentPeriod = creditPeriodKey()
  if (user.creditsPeriod !== currentPeriod) {
    user.creditsUsed = 0
    user.creditsPeriod = currentPeriod
    upsertUser(user)
  }
  const isPaid = isPaidActive(user)
  const limit = isPaid ? Number.POSITIVE_INFINITY : 3
  return {
    used: user.creditsUsed,
    remaining: isPaid ? Number.POSITIVE_INFINITY : Math.max(0, 3 - user.creditsUsed),
    limit,
    resetsAt: Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() + 1, 1),
  }
}

export function isPaidActive(user: UserRecord): boolean {
  if (user.plan === 'free') return false
  if (user.planExpiresAt && user.planExpiresAt < Date.now()) return false
  return true
}

// Consume a credit. Returns true if allowed, false if no credits left.
export function consumeCredit(user: UserRecord, opts?: { ai?: boolean }): boolean {
  const isPaid = isPaidActive(user)
  if (isPaid) return true
  const currentPeriod = creditPeriodKey()
  if (user.creditsPeriod !== currentPeriod) {
    user.creditsUsed = 0
    user.creditsPeriod = currentPeriod
  }
  // Local/free math tools may be credit-free (opts.ai=false).
  if (opts?.ai === false) return true
  if (user.creditsUsed >= 3) return false
  user.creditsUsed += 1
  upsertUser(user)
  return true
}

export function publicUser(user: UserRecord) {
  const credits = creditsRemaining(user)
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    provider: user.provider,
    createdAt: user.createdAt,
    plan: user.plan,
    planExpiresAt: user.planExpiresAt,
    planStartedAt: user.planStartedAt,
    planRenews: user.planRenews,
    processedInvoices: user.processedInvoices,
    business: user.business || {},
    whatsapp: user.whatsapp || { connected: false },
    credits: {
      used: credits.used,
      remaining: Number.isFinite(credits.remaining) ? credits.remaining : 'Unlimited',
      limit: credits.limit,
      resetsAt: credits.resetsAt,
    },
  }
}

export function parseBearer(header: string | undefined): string | null {
  if (!header || !header.startsWith('Bearer ')) return null
  return header.slice(7)
}
