import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = path.join(__dirname, '..', 'data')
const DB_FILE = path.join(DATA_DIR, 'db.json')

export interface UserRecord {
  id: string
  email: string
  name: string
  passwordHash?: string
  provider: 'local' | 'google' | 'supabase'
  createdAt: number
  plan: 'free' | 'daypass' | '14day' | 'monthly'
  planExpiresAt?: number
  planStartedAt?: number
  planRenews?: boolean
  creditsUsed: number
  creditsPeriod: string
  stripeCustomerId?: string
  processedInvoices: number
  business?: {
    name?: string
    logo?: string
    address?: string
    taxId?: string
    currency?: string
    timezone?: string
    invoicePrefix?: string
    paymentTerms?: string
  }
  whatsapp?: {
    connected: boolean
    number?: string
    updatedAt?: number
  }
  settings?: {
    notifications?: { email?: boolean; whatsapp?: boolean }
    reducedMotion?: boolean
  }
}

export interface InvoiceRecord {
  id: string
  userId: string
  fileName: string
  status: 'Draft' | 'Processing' | 'Processed' | 'Paid' | 'Pending' | 'Overdue' | 'Failed'
  vendor?: string
  customer?: string
  invoiceNumber?: string
  date?: string
  dueDate?: string
  amount?: number
  tax?: number
  discount?: number
  currency?: string
  terms?: string
  lineItems?: Array<{ description: string; quantity: number; unitPrice: number; amount: number }>
  confidence?: number
  extractedAt?: number
  data?: Record<string, unknown>
  timeline?: Array<{ label: string; at: number; detail?: string }>
}

interface DbShape {
  users: UserRecord[]
  invoices: InvoiceRecord[]
  activity: Array<{
    id: string
    userId: string
    type: string
    text: string
    at: number
    meta?: Record<string, unknown>
  }>
  leaderboard: Array<{ id: string; name: string; count: number }>
}

let db: DbShape = { users: [], invoices: [], activity: [], leaderboard: [] }
let loaded = false
let saveTimer: ReturnType<typeof setTimeout> | null = null

function load(): void {
  if (loaded) return
  loaded = true
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8')
      db = JSON.parse(raw)
    }
  } catch (err) {
    console.error('[store] failed to load db, starting fresh:', err)
    db = { users: [], invoices: [], activity: [], leaderboard: [] }
  }
  if (!db.users) db.users = []
  if (!db.invoices) db.invoices = []
  if (!db.activity) db.activity = []
  if (!db.leaderboard) db.leaderboard = []
}

function persist(): void {
  load()
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    try {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
      fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2))
    } catch (err) {
      console.error('[store] persist failed:', err)
    }
  }, 150)
}

export function getDb(): DbShape {
  load()
  return db
}

export function persistNow(): void {
  load()
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2))
  } catch (err) {
    console.error('[store] persist failed:', err)
  }
}

export function findUserByEmail(email: string): UserRecord | undefined {
  return getDb().users.find((u) => u.email.toLowerCase() === email.toLowerCase())
}

export function findUserById(id: string): UserRecord | undefined {
  return getDb().users.find((u) => u.id === id)
}

export function upsertUser(user: UserRecord): void {
  const db = getDb()
  const idx = db.users.findIndex((u) => u.id === user.id)
  if (idx >= 0) db.users[idx] = user
  else db.users.push(user)
  persist()
}

export function getInvoicesForUser(userId: string): InvoiceRecord[] {
  return getDb().invoices
    .filter((i) => i.userId === userId)
    .sort((a, b) => (b.extractedAt || 0) - (a.extractedAt || 0))
}

export function getInvoice(userId: string, id: string): InvoiceRecord | undefined {
  return getDb().invoices.find((i) => i.id === id && i.userId === userId)
}

export function upsertInvoice(inv: InvoiceRecord): void {
  const db = getDb()
  const idx = db.invoices.findIndex((i) => i.id === inv.id && i.userId === inv.userId)
  if (idx >= 0) db.invoices[idx] = inv
  else db.invoices.push(inv)
  persist()
}

export function deleteInvoice(userId: string, id: string): boolean {
  const db = getDb()
  const before = db.invoices.length
  db.invoices = db.invoices.filter((i) => !(i.id === id && i.userId === userId))
  persist()
  return db.invoices.length !== before
}

export function addActivity(userId: string, type: string, text: string, meta?: Record<string, unknown>): void {
  const db = getDb()
  db.activity.unshift({
    id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    userId,
    type,
    text,
    at: Date.now(),
    meta,
  })
  if (db.activity.length > 200) db.activity.length = 200
  persist()
}

export function getActivityForUser(userId: string, limit = 20): Array<{ id: string; type: string; text: string; at: number; meta?: Record<string, unknown> }> {
  return getDb().activity.filter((a) => a.userId === userId).slice(0, limit)
}

export function updateLeaderboard(userId: string, name: string): void {
  const db = getDb()
  const existing = db.leaderboard.find((l) => l.id === userId)
  if (existing) {
    existing.name = name
  } else {
    db.leaderboard.push({ id: userId, name, count: 0 })
  }
  persist()
}

export function bumpLeaderboard(userId: string, count: number): void {
  const db = getDb()
  const existing = db.leaderboard.find((l) => l.id === userId)
  if (existing) existing.count = count
  persist()
}

export function getTopUsers(limit = 20): Array<{ rank: number; name: string; count: number; id: string }> {
  const db = getDb()
  const sorted = [...db.leaderboard].sort((a, b) => b.count - a.count).slice(0, limit)
  return sorted.map((l, i) => ({ rank: i + 1, name: l.name, count: l.count, id: l.id }))
}
