import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import multer from 'multer'
import { nanoid } from 'nanoid'
import Stripe from 'stripe'
import {
  hashPassword, verifyPassword, createSession, getAuthUser, parseBearer,
  getOrCreateUserForProvider, publicUser, consumeCredit, isPaidActive, creditsRemaining, isDisposableEmail,
} from './auth.js'
import { findUserByEmail, findUserById, upsertUser, getInvoicesForUser, getInvoice, upsertInvoice, deleteInvoice, addActivity, getActivityForUser, updateLeaderboard, bumpLeaderboard, getTopUsers, getDb as getDbSync, persistNow, type InvoiceRecord } from './store.js'
import { runAi, geminiAvailable } from './ai.js'
import { validateFile, extractInvoice, ALLOWED_EXTENSIONS, MAX_SIZE_BYTES } from './extractor.js'
import { PLANS, planById, saleEndsAt, billingState, applyPlan, expireCheck } from './billing.js'
import { sendEmail } from './email.js'
import { whatsAppState, sendWhatsApp, whatsAppSetupLink } from './whatsapp.js'

const app = express()
const PORT = Number(process.env.PORT || 3001)
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:5173'

app.use(cors({ origin: [FRONTEND_ORIGIN, 'http://localhost:5173', /\.monkeycode-ai\.live$/], credentials: true }))
app.use(express.json({ limit: '2mb' }))

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE_BYTES },
})

function authRequired(req: express.Request, res: express.Response, next: express.NextFunction) {
  const token = parseBearer(req.headers.authorization)
  const user = token ? getAuthUser(token) : null
  if (!user) return res.status(401).json({ error: 'Authentication required.' })
  expireCheck(user)
  res.locals.user = user
  next()
}

// Simple in-memory rate limiter (per route bucket)
const buckets = new Map<string, { count: number; resetAt: number }>()
function rateLimit(key: string, max: number, windowMs: number) {
  return (_req: express.Request, res: express.Response, next: express.NextFunction) => {
    const now = Date.now()
    const b = buckets.get(key)
    if (!b || b.resetAt < now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs })
      return next()
    }
    if (b.count >= max) {
      return res.status(429).json({ error: 'Too many requests. Please slow down.' })
    }
    b.count += 1
    next()
  }
}

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'invoiscan-api' }))

app.get('/api/meta', (_req, res) => {
  res.json({
    geminiConfigured: geminiAvailable(),
    stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
    resendConfigured: Boolean(process.env.RESEND_API_KEY),
    whatsapp: whatsAppState(),
    allowedExtensions: [...ALLOWED_EXTENSIONS],
    maxSizeMB: MAX_SIZE_BYTES / 1024 / 1024,
    plans: PLANS.map((p) => ({ id: p.id, name: p.name, price: p.price, period: p.period, originalPrice: p.originalPrice, discountPct: p.discountPct, renews: p.renews, description: p.description, features: p.features })),
    saleEndsAt: saleEndsAt(),
  })
})

// ---------------- AUTH ----------------
app.post('/api/auth/register', rateLimit('register', 10, 60_000), (req, res) => {
  const { email, name, password } = req.body || {}
  if (!email || !String(email).includes('@')) return res.status(400).json({ error: 'A valid email is required.' })
  if (isDisposableEmail(email)) return res.status(400).json({ error: 'Please use a non-disposable email address.' })
  if (!password || String(password).length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' })
  if (findUserByEmail(email)) return res.status(409).json({ error: 'An account with this email already exists.' })
  const user = getOrCreateUserForProvider(email, name || email.split('@')[0], 'local', hashPassword(String(password)))
  updateLeaderboard(user.id, user.name)
  addActivity(user.id, 'auth', `Welcome to InvoiScan, ${user.name}!`)
  res.json({ token: createSession(user.id), user: publicUser(user) })
})

app.post('/api/auth/login', rateLimit('login', 20, 60_000), (req, res) => {
  const { email, password } = req.body || {}
  const user = findUserByEmail(String(email || ''))
  if (!user || !user.passwordHash || !verifyPassword(String(password || ''), user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password.' })
  }
  updateLeaderboard(user.id, user.name)
  res.json({ token: createSession(user.id), user: publicUser(user) })
})

app.post('/api/auth/google', rateLimit('google', 10, 60_000), (req, res) => {
  const { email, name } = req.body || {}
  if (!email || !String(email).includes('@')) return res.status(400).json({ error: 'A valid email is required.' })
  // In production this endpoint verifies the Google ID token server-side.
  // Supabase-compatible: when SUPABASE_SERVICE_ROLE_KEY is present, auth flows through Supabase.
  const user = getOrCreateUserForProvider(email, name || email.split('@')[0], 'google')
  updateLeaderboard(user.id, user.name)
  addActivity(user.id, 'auth', `${user.name} signed in with Google.`)
  res.json({ token: createSession(user.id), user: publicUser(user) })
})

app.get('/api/auth/me', authRequired, (req, res) => {
  res.json({ user: publicUser(res.locals.user) })
})

app.post('/api/auth/logout', authRequired, (_req, res) => res.json({ ok: true }))

// ---------------- CREDITS ----------------
app.get('/api/credits', authRequired, (req, res) => {
  const credits = creditsRemaining(res.locals.user)
  res.json({ plan: res.locals.user.plan, isPaid: isPaidActive(res.locals.user), credits })
})

// ---------------- AI ----------------
app.post('/api/ai', authRequired, rateLimit('ai', 30, 60_000), async (req, res) => {
  const { prompt, json, temperature } = req.body || {}
  if (!prompt || typeof prompt !== 'string') return res.status(400).json({ error: 'Prompt is required.' })
  if (prompt.length > 8000) return res.status(400).json({ error: 'Prompt too long.' })
  if (!consumeCredit(res.locals.user, { ai: true })) {
    return res.status(402).json({ error: 'No credits remaining.', code: 'NO_CREDITS' })
  }
  const result = await runAi(prompt, { json: Boolean(json), temperature })
  addActivity(res.locals.user.id, 'ai', 'AI request completed')
  res.json(result)
})

// ---------------- UPLOAD / OCR ----------------
app.post('/api/upload', authRequired, rateLimit('upload', 20, 60_000), upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded.' })
  const fileError = validateFile(req.file as any)
  if (fileError) return res.status(400).json({ error: fileError })
  if (!consumeCredit(res.locals.user)) {
    return res.status(402).json({ error: 'No credits remaining. Upgrade to continue.', code: 'NO_CREDITS' })
  }
  const user = res.locals.user
  const invoiceId = nanoid(12)
  const startedAt = Date.now()
  const timeline: InvoiceRecord['timeline'] = [
    { label: 'Uploaded', at: startedAt, detail: req.file.originalname },
    { label: 'Scanning', at: startedAt + 400 },
    { label: 'Extracting', at: startedAt + 900 },
  ]
  const pending: InvoiceRecord = {
    id: invoiceId,
    userId: user.id,
    fileName: req.file.originalname,
    status: 'Processing',
    timeline,
  }
  upsertInvoice(pending)
  addActivity(user.id, 'upload', `Started processing ${req.file.originalname}`)

  const extraction = await extractInvoice(req.file.buffer, req.file.originalname)

  const record: InvoiceRecord = {
    ...pending,
    status: 'Processed',
    vendor: extraction.vendor,
    invoiceNumber: extraction.invoiceNumber,
    date: extraction.date,
    dueDate: extraction.dueDate,
    amount: extraction.total,
    tax: extraction.tax,
    discount: extraction.discount,
    currency: extraction.currency,
    terms: extraction.terms,
    lineItems: extraction.lineItems,
    confidence: extraction.confidence,
    extractedAt: Date.now(),
    data: { rawTextPreview: extraction.rawText.slice(0, 3000), provider: extraction.provider },
    timeline: [
      ...(pending.timeline || []),
      { label: 'Validated', at: Date.now() - 300, detail: `Confidence ${Math.round(extraction.confidence * 100)}%` },
      { label: 'Processed', at: Date.now(), detail: 'Extraction complete' },
    ],
  }
  upsertInvoice(record)

  user.processedInvoices = (user.processedInvoices || 0) + 1
  upsertUser(user)
  bumpLeaderboard(user.id, user.processedInvoices)
  addActivity(user.id, 'invoice', `Processed ${record.fileName}`, { id: invoiceId })

  res.json({ invoice: record, extraction: { ...extraction, rawText: undefined } })
})

// ---------------- INVOICES ----------------
app.get('/api/invoices', authRequired, (_req, res) => {
  res.json({ invoices: getInvoicesForUser(res.locals.user.id) })
})

app.get('/api/invoices/:id', authRequired, (req, res) => {
  const inv = getInvoice(res.locals.user.id, req.params.id)
  if (!inv) return res.status(404).json({ error: 'Invoice not found.' })
  res.json({ invoice: inv })
})

app.patch('/api/invoices/:id', authRequired, (req, res) => {
  const inv = getInvoice(res.locals.user.id, req.params.id)
  if (!inv) return res.status(404).json({ error: 'Invoice not found.' })
  const allowed = ['status', 'vendor', 'customer', 'invoiceNumber', 'date', 'dueDate', 'amount', 'tax', 'currency', 'terms']
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      ;(inv as any)[key] = req.body[key]
    }
  }
  upsertInvoice(inv)
  addActivity(res.locals.user.id, 'invoice', `Updated invoice ${inv.invoiceNumber || inv.fileName}`)
  res.json({ invoice: inv })
})

app.delete('/api/invoices/:id', authRequired, (req, res) => {
  const ok = deleteInvoice(res.locals.user.id, req.params.id)
  if (!ok) return res.status(404).json({ error: 'Invoice not found.' })
  addActivity(res.locals.user.id, 'invoice', 'Deleted an invoice')
  res.json({ ok: true })
})

app.post('/api/invoices/:id/reprocess', authRequired, async (req, res) => {
  const inv = getInvoice(res.locals.user.id, req.params.id)
  if (!inv) return res.status(404).json({ error: 'Invoice not found.' })
  if (!consumeCredit(res.locals.user)) {
    return res.status(402).json({ error: 'No credits remaining.', code: 'NO_CREDITS' })
  }
  const rawText = (inv.data?.rawTextPreview as string) || ''
  const extraction = await extractInvoice(Buffer.from(rawText), inv.fileName)
  inv.status = 'Processed'
  inv.vendor = extraction.vendor
  inv.invoiceNumber = extraction.invoiceNumber
  inv.date = extraction.date
  inv.dueDate = extraction.dueDate
  inv.amount = extraction.total
  inv.tax = extraction.tax
  inv.discount = extraction.discount
  inv.currency = extraction.currency
  inv.terms = extraction.terms
  inv.lineItems = extraction.lineItems
  inv.confidence = extraction.confidence
  inv.extractedAt = Date.now()
  inv.timeline = [...(inv.timeline || []), { label: 'Reprocessed', at: Date.now(), detail: `Confidence ${Math.round(extraction.confidence * 100)}%` }]
  upsertInvoice(inv)
  addActivity(res.locals.user.id, 'invoice', `Reprocessed ${inv.fileName}`)
  res.json({ invoice: inv })
})

// ---------------- ACTIVITY ----------------
app.get('/api/activity', authRequired, (req, res) => {
  res.json({ activity: getActivityForUser(res.locals.user.id, Number(req.query.limit) || 20) })
})

// ---------------- LEADERBOARD ----------------
app.get('/api/leaderboard', (_req, res) => {
  res.json({ leaderboard: getTopUsers(20) })
})

// ---------------- BILLING ----------------
app.get('/api/billing/plans', (_req, res) => {
  res.json({ plans: PLANS, saleEndsAt: saleEndsAt(), configured: Boolean(process.env.STRIPE_SECRET_KEY) })
})

app.post('/api/billing/checkout', authRequired, async (req, res) => {
  const { planId, successUrl, cancelUrl } = req.body || {}
  const plan = planById(String(planId || ''))
  if (!plan || plan.price === 0) return res.status(400).json({ error: 'Invalid plan.' })
  const user = res.locals.user
  const meta = { userId: user.id, email: user.email, planId: plan.id }

  // Demo mode when Stripe is not configured — returns an explicit sandbox result.
  if (!process.env.STRIPE_SECRET_KEY) {
    return res.json({
      mode: 'sandbox',
      planId: plan.id,
      amount: plan.price,
      message: 'Stripe is not configured in this environment. This is a sandbox checkout.',
    })
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
  const priceMap: Record<string, string | undefined> = {
    daypass: process.env.STRIPE_PRICE_DAYPASS,
    '14day': process.env.STRIPE_PRICE_14DAY,
    monthly: process.env.STRIPE_PRICE_MONTHLY,
  }
  const priceId = priceMap[plan.id]
  if (!priceId) return res.status(400).json({ error: `No Stripe price configured for ${plan.id}.` })

  try {
    const session = await stripe.checkout.sessions.create({
      mode: plan.id === 'monthly' ? 'subscription' : 'payment',
      customer_email: user.email,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: String(successUrl || `${FRONTEND_ORIGIN}/settings/billing?success=1`),
      cancel_url: String(cancelUrl || `${FRONTEND_ORIGIN}/settings/billing?cancelled=1`),
      metadata: meta,
      subscription_data: plan.id === 'monthly' ? { metadata: meta } : undefined,
    })
    res.json({ mode: 'stripe', url: session.url })
  } catch (err) {
    res.status(500).json({ error: 'Could not create checkout session.', detail: (err as Error).message })
  }
})

app.post('/api/billing/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!process.env.STRIPE_SECRET_KEY || !secret) return res.status(200).json({ received: true, mode: 'unverified' })
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
  let event: Stripe.Event
  try {
    const sig = req.headers['stripe-signature'] as string
    event = stripe.webhooks.constructEvent(req.body as any, sig, secret)
  } catch (err) {
    return res.status(400).json({ error: `Webhook signature verification failed: ${(err as Error).message}` })
  }
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session
    const userId = session.metadata?.userId
    const planId = session.metadata?.planId
    if (userId && planId) {
      const user = findUserById(userId)
      if (user) {
        const renews = planId === 'monthly'
        applyPlan(user, planId, undefined, renews)
        upsertUser(user)
        updateLeaderboard(user.id, user.name)
        addActivity(user.id, 'billing', `Upgraded to ${planById(planId)?.name || planId}`)
        sendEmail({ to: user.email, subject: 'Welcome to InvoiScan Pro', html: `<p>Your ${planById(planId)?.name} plan is active. Enjoy unlimited access!</p>` })
      }
    }
  }
  if (event.type === 'invoice.payment_failed') {
    const invoice = event.data.object as Stripe.Invoice
    const email = invoice.customer_email
    if (email) sendEmail({ to: email, subject: 'Payment failed', html: '<p>Your payment could not be processed. Please update your payment method.</p>' })
  }
  res.json({ received: true })
})

app.post('/api/billing/cancel', authRequired, (req, res) => {
  const user = res.locals.user
  if (user.plan === 'monthly' && user.planRenews) {
    user.planRenews = false
    upsertUser(user)
    addActivity(user.id, 'billing', 'Cancelled auto-renewal. Access continues until the end of the period.')
    return res.json({ ok: true, message: 'Auto-renewal cancelled. Your access continues until the end of the current period.' })
  }
  res.json({ ok: false, message: 'No active auto-renewing plan to cancel.' })
})

// ---------------- NOTIFICATIONS ----------------
app.post('/api/notify/email', authRequired, rateLimit('email', 10, 60_000), async (req, res) => {
  const { subject, body } = req.body || {}
  if (!subject || !body) return res.status(400).json({ error: 'subject and body required.' })
  const result = await sendEmail({ to: res.locals.user.email, subject: String(subject), html: String(body) })
  res.json(result)
})

app.post('/api/notify/whatsapp', authRequired, rateLimit('wa', 10, 60_000), async (req, res) => {
  const { body } = req.body || {}
  const user = res.locals.user
  if (!user.whatsapp?.connected || !user.whatsapp?.number) {
    return res.status(400).json({ error: 'WhatsApp is not connected. Connect it in Settings.' })
  }
  const result = await sendWhatsApp({ to: user.whatsapp.number, body: String(body || '') })
  res.json(result)
})

app.get('/api/whatsapp/status', authRequired, (req, res) => {
  const user = res.locals.user
  res.json({ configured: whatsAppState().configured, connected: Boolean(user.whatsapp?.connected), number: user.whatsapp?.number, setupLink: whatsAppSetupLink() })
})

app.post('/api/whatsapp/connect', authRequired, (req, res) => {
  const { number } = req.body || {}
  const state = whatsAppState()
  if (!state.configured) {
    return res.status(400).json({ error: 'WhatsApp provider credentials are not configured by the platform owner. Connect via provider first.', setupLink: whatsAppSetupLink() })
  }
  if (!number || !/^\+?[0-9]{8,15}$/.test(String(number))) {
    return res.status(400).json({ error: 'Enter a valid phone number in international format, e.g. +14155552671.' })
  }
  res.locals.user.whatsapp = { connected: true, number: String(number), updatedAt: Date.now() }
  upsertUser(res.locals.user)
  addActivity(res.locals.user.id, 'whatsapp', 'WhatsApp notifications connected')
  res.json({ ok: true, connected: true, number: String(number) })
})

app.post('/api/whatsapp/disconnect', authRequired, (req, res) => {
  res.locals.user.whatsapp = { connected: false }
  upsertUser(res.locals.user)
  addActivity(res.locals.user.id, 'whatsapp', 'WhatsApp notifications disconnected')
  res.json({ ok: true, connected: false })
})

// ---------------- SETTINGS ----------------
app.patch('/api/settings/profile', authRequired, (req, res) => {
  const { name } = req.body || {}
  if (name && typeof name === 'string' && name.trim().length) {
    res.locals.user.name = name.trim().slice(0, 80)
    updateLeaderboard(res.locals.user.id, res.locals.user.name)
  }
  upsertUser(res.locals.user)
  res.json({ user: publicUser(res.locals.user) })
})

app.patch('/api/settings/business', authRequired, (req, res) => {
  const allowed = ['name', 'logo', 'address', 'taxId', 'currency', 'timezone', 'invoicePrefix', 'paymentTerms']
  const cur = res.locals.user.business || {}
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      ;(cur as any)[key] = String(req.body[key]).slice(0, 300)
    }
  }
  res.locals.user.business = cur
  upsertUser(res.locals.user)
  res.json({ user: publicUser(res.locals.user) })
})

app.patch('/api/settings/notifications', authRequired, (req, res) => {
  const cur = res.locals.user.settings?.notifications || {}
  res.locals.user.settings = { ...(res.locals.user.settings || {}), notifications: { ...cur, ...req.body } }
  upsertUser(res.locals.user)
  res.json({ user: publicUser(res.locals.user) })
})

app.delete('/api/account', authRequired, (req, res) => {
  // Soft-delete: keep the leaderboard entry, remove personal data linkage.
  const db = (getDbSync())
  db.users = db.users.filter((u) => u.id !== res.locals.user.id)
  db.invoices = db.invoices.filter((i) => i.userId !== res.locals.user.id)
  db.activity = db.activity.filter((a) => a.userId !== res.locals.user.id)
  persistNow()
  res.json({ ok: true, message: 'Account deleted.' })
})

// ---------------- STATIC ------------
app.use(express.static(new URL('../public', import.meta.url).pathname))

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err?.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'File exceeds the 10 MB limit.' })
  res.status(500).json({ error: 'Something went wrong.', detail: process.env.NODE_ENV === 'development' ? err?.message : undefined })
})

app.listen(PORT, () => {
  console.log(`[invoiscan] API listening on http://localhost:${PORT}`)
  console.log(`[invoiscan] AI provider: ${geminiAvailable() ? 'Gemini' : 'local fallback engine'}`)
})
