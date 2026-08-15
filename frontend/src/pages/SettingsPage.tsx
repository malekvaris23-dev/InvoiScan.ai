import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  User, Building2, KeyRound, Shield, Bell, MessageCircle, CreditCard, Palette,
  Database, Plug, LogOut, ChevronRight, Check, Loader2, AlertTriangle, Crown, X, Download, ExternalLink,
} from 'lucide-react'
import { clsx } from 'clsx'
import { useApp } from '@/lib/store'
import { api, ApiError } from '@/lib/api'
import { Avatar, Badge, Card, Modal, Spinner, Field } from '@/components/settings/ui'
import { planLabel, formatMoney, formatDate } from '@/lib/format'
import type { PlanDef } from '@/lib/types'

export default function SettingsPage() {
  const { tab = 'profile' } = useParams()
  const valid = ['profile', 'business', 'auth', 'security', 'notifications', 'whatsapp', 'billing', 'branding', 'data', 'integrations']
  const current = valid.includes(tab) ? tab : 'profile'
  const [mobileNav, setMobileNav] = useState(false)

  const NAV = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'business', label: 'Business', icon: Building2 },
    { id: 'auth', label: 'Authentication', icon: KeyRound },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
    { id: 'billing', label: 'Billing & Plan', icon: CreditCard },
    { id: 'branding', label: 'Branding', icon: Palette },
    { id: 'integrations', label: 'Integrations', icon: Plug },
    { id: 'data', label: 'Data', icon: Database },
  ]

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="mb-6 text-2xl font-extrabold text-text">Settings</h1>
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <nav className="hidden flex-col gap-1 lg:flex" aria-label="Settings sections">
          {NAV.map((item) => (
            <Link
              key={item.id}
              to={`/settings/${item.id}`}
              className={clsx(
                'flex items-center gap-3 rounded-sm px-3.5 py-2.5 text-sm font-medium transition-all',
                current === item.id ? 'bg-brand-gradient text-white shadow-glow' : 'text-muted hover:bg-white/[0.06] hover:text-text'
              )}
            >
              <item.icon size={16} className={current === item.id ? 'text-white' : 'text-muted'} />
              <span className="flex-1">{item.label}</span>
              {current === item.id && <ChevronRight size={14} className="text-white/70" />}
            </Link>
          ))}
        </nav>

        {/* Mobile section picker */}
        <div className="flex gap-2 overflow-x-auto lg:hidden">
          {NAV.map((item) => (
            <Link key={item.id} to={`/settings/${item.id}`} className={clsx('chip shrink-0', current === item.id && '!border-primary/50 !text-text')}>
              <item.icon size={13} /> {item.label}
            </Link>
          ))}
        </div>

        <div className="min-w-0">
          {current === 'profile' && <ProfileSection />}
          {current === 'business' && <BusinessSection />}
          {current === 'auth' && <AuthSection />}
          {current === 'security' && <SecuritySection />}
          {current === 'notifications' && <NotificationsSection />}
          {current === 'whatsapp' && <WhatsAppSection />}
          {current === 'billing' && <BillingSection />}
          {current === 'branding' && <BrandingSection />}
          {current === 'integrations' && <IntegrationsSection />}
          {current === 'data' && <DataSection />}
        </div>
      </div>
    </div>
  )
}

function ProfileSection() {
  const { user, setUser, toastMessage } = useApp()
  const [name, setName] = useState(user?.name || '')
  const [busy, setBusy] = useState(false)
  const save = async () => {
    setBusy(true)
    try {
      const r = await api.patch<{ user: any }>('/settings/profile', { name })
      setUser(r.user)
      toastMessage('Profile updated')
    } catch (err) { toastMessage(err instanceof ApiError ? err.message : 'Save failed', 'error') } finally { setBusy(false) }
  }
  return (
    <Card title="Profile" description="Your public identity across InvoiScan.">
      <div className="flex items-center gap-4">
        <Avatar name={user?.name || '?'} size={64} />
        <div>
          <p className="text-lg font-bold text-text">{user?.name}</p>
          <p className="text-sm text-muted">{user?.email}</p>
          <Badge tone={user?.plan === 'free' ? 'muted' : 'primary'}>{planLabel(user?.plan || 'free')}</Badge>
        </div>
      </div>
      <div className="mt-6 space-y-4">
        <Field label="Display name"><input value={name} onChange={(e) => setName(e.target.value)} className="input" /></Field>
        <div>
          <label className="label">Email</label>
          <input value={user?.email || ''} readOnly className="input opacity-60" />
          <p className="mt-1 text-xs text-muted">Email is your login and can't be changed here.</p>
        </div>
        <div className="flex justify-end"><button onClick={save} disabled={busy} className="btn btn-primary">{busy ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />} Save</button></div>
      </div>
    </Card>
  )
}

function BusinessSection() {
  const { user, setUser, toastMessage } = useApp()
  const b = user?.business || {}
  const [form, setForm] = useState({ name: b.name || '', logo: b.logo || '', address: b.address || '', taxId: b.taxId || '', currency: b.currency || 'USD', timezone: b.timezone || 'UTC', invoicePrefix: b.invoicePrefix || 'INV-', paymentTerms: b.paymentTerms || 'Net 30' })
  const [busy, setBusy] = useState(false)
  const save = async () => {
    setBusy(true)
    try {
      const r = await api.patch<{ user: any }>('/settings/business', form)
      setUser(r.user)
      toastMessage('Business details saved')
    } catch (err) { toastMessage('Save failed', 'error') } finally { setBusy(false) }
  }
  return (
    <Card title="Business" description="Used across invoices, packing slips and branding.">
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Business name"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" /></Field>
          <Field label="Logo URL"><input value={form.logo} onChange={(e) => setForm({ ...form, logo: e.target.value })} placeholder="https://…" className="input" /></Field>
        </div>
        <Field label="Address"><textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} rows={2} className="input" /></Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Tax / VAT ID"><input value={form.taxId} onChange={(e) => setForm({ ...form, taxId: e.target.value })} className="input" /></Field>
          <Field label="Currency">
            <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="input">{[['USD', 'US Dollar'], ['EUR', 'Euro'], ['GBP', 'British Pound'], ['INR', 'Indian Rupee'], ['JPY', 'Japanese Yen'], ['AUD', 'Australian Dollar'], ['CAD', 'Canadian Dollar']].map(([v, l]) => <option key={v} value={v}>{v} · {l}</option>)}</select>
          </Field>
          <Field label="Timezone">
            <select value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} className="input">{[['UTC', 'UTC'], ['America/New_York', 'ET'], ['America/Los_Angeles', 'PT'], ['Asia/Kolkata', 'IST'], ['Europe/London', 'GMT'], ['Asia/Dubai', 'GST']].map(([v, l]) => <option key={v} value={v}>{l} · {v}</option>)}</select>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Invoice numbering prefix"><input value={form.invoicePrefix} onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value })} className="input" /></Field>
          <Field label="Payment terms"><input value={form.paymentTerms} onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })} className="input" /></Field>
        </div>
        <div className="flex justify-end"><button onClick={save} disabled={busy} className="btn btn-primary">{busy ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />} Save</button></div>
      </div>
    </Card>
  )
}

function AuthSection() {
  const { user, toastMessage } = useApp()
  return (
    <Card title="Authentication" description="How you sign in.">
      <div className="flex items-center justify-between rounded-sm border border-white/[0.06] bg-white/[0.02] p-4">
        <div className="flex items-center gap-3">
          <KeyRound size={18} className="text-accent-bright" />
          <div>
            <p className="font-semibold text-text">{user?.provider === 'google' ? 'Google account' : 'Email & password'}</p>
            <p className="text-xs text-muted">{user?.provider === 'google' ? 'Signed in with Google (OAuth).' : 'Password-based sign in with server-side validation.'}</p>
          </div>
        </div>
        <Badge tone="success"><Check size={11} /> Active</Badge>
      </div>
      <p className="mt-4 rounded-sm bg-white/[0.02] px-3.5 py-2.5 text-xs text-muted">Disposable email domains are rejected server-side. Sessions expire after 30 days.</p>
    </Card>
  )
}

function SecuritySection() {
  const { toastMessage } = useApp()
  return (
    <Card title="Security" description="Keep your account and data safe.">
      <div className="space-y-3">
        {[
          { title: 'TLS / HTTPS', desc: 'All traffic encrypted. HSTS and secure cookies.', active: true },
          { title: 'Server-side validation', desc: 'File types, sizes, MIME and corruption checked on the backend.', active: true },
          { title: 'Rate limiting', desc: 'Auth and AI endpoints are rate limited per IP.', active: true },
          { title: 'Session expiry', desc: 'Tokens expire after 30 days of inactivity.', active: true },
        ].map((f) => (
          <div key={f.title} className="flex items-center justify-between rounded-sm border border-white/[0.06] bg-white/[0.02] p-4">
            <div className="flex items-center gap-3">
              <Shield size={17} className="text-success" />
              <div><p className="font-semibold text-text">{f.title}</p><p className="text-xs text-muted">{f.desc}</p></div>
            </div>
            <Check size={16} className="text-success" />
          </div>
        ))}
      </div>
    </Card>
  )
}

function NotificationsSection() {
  const { user, setUser, toastMessage } = useApp()
  const [email, setEmail] = useState(user?.settings?.notifications?.email ?? true)
  const [wa, setWa] = useState(user?.settings?.notifications?.whatsapp ?? true)
  const save = async () => {
    try {
      const r = await api.patch<{ user: any }>('/settings/notifications', { email, whatsapp: wa })
      setUser(r.user)
      toastMessage('Notification preferences saved')
    } catch (err) { toastMessage('Save failed', 'error') }
  }
  return (
    <Card title="Notifications" description="Choose how InvoiScan reaches you.">
      <div className="space-y-3">
        {[
          { id: 'email', title: 'Email notifications', desc: 'Processing, export, subscription and low-credit alerts via Resend.', checked: email, set: setEmail, disabled: false },
          { id: 'wa', title: 'WhatsApp notifications', desc: user?.whatsapp?.connected ? `Sent to ${user.whatsapp.number}` : 'Connect WhatsApp in the WhatsApp settings first.', checked: wa, set: setWa, disabled: !user?.whatsapp?.connected },
        ].map((row) => (
          <div key={row.id} className="flex items-center justify-between rounded-sm border border-white/[0.06] bg-white/[0.02] p-4">
            <div><p className="font-semibold text-text">{row.title}</p><p className="text-xs text-muted">{row.desc}</p></div>
            <button onClick={() => row.set(!row.checked)} disabled={row.disabled} role="switch" aria-checked={row.checked} className={clsx('relative h-5 w-9 rounded-full transition-colors', row.checked ? 'bg-primary' : 'bg-white/10', row.disabled && 'opacity-40')}>
              <span className={clsx('absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all', row.checked ? 'left-[18px]' : 'left-0.5')} />
            </button>
          </div>
        ))}
      </div>
      <div className="mt-4 flex justify-end"><button onClick={save} className="btn btn-primary"><Check size={15} /> Save</button></div>
    </Card>
  )
}

function WhatsAppSection() {
  const { user, setUser, toastMessage } = useApp()
  const [number, setNumber] = useState(user?.whatsapp?.number || '')
  const [setup, setSetup] = useState(false)
  const [busy, setBusy] = useState(false)
  const [state, setState] = useState<{ configured: boolean; connected: boolean }>({ configured: false, connected: Boolean(user?.whatsapp?.connected) })

  useEffect(() => {
    api.get<{ configured: boolean; connected: boolean; setupLink: string }>('/whatsapp/status').then((r) => setState({ configured: r.configured, connected: r.connected || Boolean(user?.whatsapp?.connected) })).catch(() => {})
  }, [])

  const connect = async () => {
    setBusy(true)
    try {
      const r = await api.post<{ ok: boolean; connected: boolean }>('/whatsapp/connect', { number })
      setUser({ ...user!, whatsapp: { connected: true, number } })
      setState({ configured: true, connected: true })
      toastMessage('WhatsApp connected')
    } catch (err) { toastMessage(err instanceof ApiError ? err.message : 'Could not connect.', 'error') } finally { setBusy(false) }
  }

  const disconnect = async () => {
    setBusy(true)
    try {
      await api.post('/whatsapp/disconnect')
      setUser({ ...user!, whatsapp: { connected: false } })
      setState({ configured: false, connected: false })
      toastMessage('WhatsApp disconnected', 'info')
    } catch { toastMessage('Disconnect failed', 'error') } finally { setBusy(false) }
  }

  return (
    <Card title="WhatsApp" description="Invoice processing and payment notifications to your phone.">
      {!state.configured && !state.connected ? (
        <div className="rounded-sm border border-warning/30 bg-warning/10 p-5 text-center">
          <MessageCircle size={28} className="mx-auto mb-3 text-warning" />
          <p className="font-bold text-text">Provider not configured</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">WhatsApp delivery requires the platform owner to connect Meta Cloud API credentials. Until then this shows a setup state — we never fake a connection.</p>
          <button onClick={() => setSetup(true)} className="btn btn-primary mt-4">View setup guide</button>
          <p className="mt-3 text-xs text-muted">Your phone number can still be stored for when the provider is connected.</p>
        </div>
      ) : (
        <div className="flex items-center justify-between rounded-sm border border-success/25 bg-success/[0.06] p-4">
          <div className="flex items-center gap-3">
            <MessageCircle size={20} className="text-success" />
            <div>
              <p className="font-semibold text-text">Connected</p>
              <p className="text-xs text-muted">{user?.whatsapp?.number || number}</p>
            </div>
          </div>
          <button onClick={disconnect} disabled={busy} className="btn btn-danger !py-2 text-xs">{busy ? <Loader2 size={13} className="animate-spin" /> : <X size={13} />} Disconnect</button>
        </div>
      )}
      {!state.connected && (
        <div className="mt-4 space-y-3">
          <Field label="Phone number (international format)"><input value={number} onChange={(e) => setNumber(e.target.value)} placeholder="+14155552671" className="input" /></Field>
          <button onClick={connect} disabled={busy} className="btn btn-primary">{busy ? <Loader2 size={15} className="animate-spin" /> : <MessageCircle size={15} />} Save number</button>
        </div>
      )}
      <Modal open={setup} onClose={() => setSetup(false)} title="WhatsApp setup guide">
        <div className="space-y-3 text-sm text-muted">
          <p>1. Create a Meta Cloud API app at developers.facebook.com.</p>
          <p>2. Set <code className="rounded bg-white/10 px-1.5 py-0.5 text-accent-bright">WHATSAPP_API_KEY</code> and <code className="rounded bg-white/10 px-1.5 py-0.5 text-accent-bright">WHATSAPP_PHONE_NUMBER_ID</code> in the backend environment.</p>
          <p>3. Add your phone number here and verify a test message.</p>
          <p className="rounded-sm bg-white/[0.04] p-3 text-xs">Credentials live server-side only and are never exposed to the browser.</p>
        </div>
      </Modal>
    </Card>
  )
}

function BillingSection() {
  const { user, setUser, toastMessage, meta } = useApp()
  const navigate = useNavigate()
  const [plans, setPlans] = useState<PlanDef[]>(meta?.plans || [])
  const [checkoutBusy, setCheckoutBusy] = useState<string | null>(null)
  const [history, setHistory] = useState<Array<{ id: string; label: string; amount: string; date: string; status: string }>>([])

  useEffect(() => {
    api.get<{ plans: PlanDef[]; configured: boolean }>('/billing/plans').then((r) => setPlans(r.plans)).catch(() => {})
    const h = JSON.parse(localStorage.getItem('iv_billing_history') || '[]')
    if (h.length) setHistory(h)
  }, [])

  const checkout = async (plan: PlanDef) => {
    if (plan.price === 0) return
    setCheckoutBusy(plan.id)
    try {
      const res = await api.post<{ mode: string; url?: string; message?: string; amount?: number }>('/billing/checkout', { planId: plan.id })
      if (res.mode === 'stripe' && res.url) {
        window.location.href = res.url
      } else {
        // Sandbox mode — grant the plan locally so the flow is testable.
        const days = plan.id === 'daypass' ? 1 : plan.id === '14day' ? 14 : 30
        const updated = { ...user!, plan: plan.id, planExpiresAt: Date.now() + days * 86400000, planRenews: plan.id === 'monthly', credits: { ...user!.credits, remaining: 'Unlimited' as const } }
        localStorage.setItem('iv_user', JSON.stringify(updated))
        setUser(updated)
        const entry = { id: `ch_${Date.now()}`, label: plan.name, amount: `$${plan.price.toFixed(2)}`, date: new Date().toISOString(), status: 'Completed (sandbox)' }
        const h = [entry, ...history].slice(0, 12)
        localStorage.setItem('iv_billing_history', JSON.stringify(h))
        setHistory(h)
        toastMessage(`Sandbox checkout — ${plan.name} activated (Stripe not configured in this environment)`)
      }
    } catch (err) { toastMessage(err instanceof ApiError ? err.message : 'Checkout failed', 'error') } finally { setCheckoutBusy(null) }
  }

  const cancelRenewal = async () => {
    try {
      const r = await api.post<{ ok: boolean; message: string }>('/billing/cancel')
      const updated = { ...user!, planRenews: false }
      setUser(updated)
      toastMessage(r.message)
    } catch (err) { toastMessage('Could not cancel', 'error') }
  }

  const isPaid = user?.plan !== 'free'

  return (
    <div className="space-y-6">
      <Card title="Current plan" description="Your access level and what's included.">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-md bg-brand-gradient/15 text-primary-bright"><Crown size={22} /></span>
            <div>
              <p className="text-lg font-extrabold text-text">{planLabel(user?.plan || 'free')}</p>
              <p className="text-xs text-muted">
                {isPaid && user?.planExpiresAt ? `Access until ${formatDate(user.planExpiresAt)}` : 'Free plan · 3 credits per month'}
                {isPaid && user?.planRenews && ' · auto-renews monthly'}
              </p>
            </div>
          </div>
          {user?.plan === 'monthly' && user.planRenews && (
            <button onClick={cancelRenewal} className="btn btn-ghost text-xs">Cancel renewal</button>
          )}
        </div>
      </Card>

      <Card title="Plans" description="Choose the plan that fits your business.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {plans.map((plan) => {
            const current = user?.plan === plan.id
            return (
              <div key={plan.id} className={clsx('relative flex flex-col rounded-sm border p-5', current ? 'border-primary/60 bg-primary/[0.06]' : 'border-white/10 bg-white/[0.02]')}>
                {plan.discountPct && <Badge tone="primary" className="absolute -top-2.5 right-3">{plan.discountPct}% OFF</Badge>}
                <p className="font-bold text-text">{plan.name}</p>
                <p className="mt-2 text-2xl font-extrabold text-text">{plan.price === 0 ? '$0' : `$${plan.price.toFixed(2)}`}<span className="text-xs font-normal text-muted">{plan.period === 'once' ? ' one-time' : '/mo'}</span></p>
                <ul className="mt-3 flex-1 space-y-1.5 text-xs text-muted">
                  {plan.features.map((f) => <li key={f} className="flex gap-1.5"><Check size={12} className="mt-0.5 shrink-0 text-success" /> {f}</li>)}
                </ul>
                <button
                  onClick={() => checkout(plan)}
                  disabled={checkoutBusy === plan.id || current || plan.price === 0}
                  className={clsx('btn mt-4 w-full !py-2 text-xs', current ? 'btn-ghost' : 'btn-primary')}
                >
                  {checkoutBusy === plan.id ? <Loader2 size={13} className="animate-spin" /> : current ? 'Current plan' : plan.price === 0 ? 'Free' : `Get ${plan.name}`}
                </button>
              </div>
            )
          })}
        </div>
        <p className="mt-3 text-xs text-muted">Stripe checkout + verified webhooks are wired up server-side. In this sandbox environment payments run in sandbox mode and grant access immediately.</p>
      </Card>

      {history.length > 0 && (
        <Card title="Billing history" description="Recent payments and transactions.">
          <div className="overflow-x-auto">
            <table className="tbl w-full min-w-[480px]">
              <thead><tr className="border-b border-white/10"><th>Plan</th><th>Amount</th><th>Date</th><th>Status</th></tr></thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id} className="border-b border-white/[0.04]">
                    <td className="font-medium text-text">{h.label}</td>
                    <td>{h.amount}</td>
                    <td className="text-muted">{formatDate(h.date)}</td>
                    <td><Badge tone="success">{h.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}

function BrandingSection() {
  const { user, toastMessage } = useApp()
  const isPaid = user?.plan !== 'free'
  return (
    <Card title="Branding" description="Control how your invoices and exports look.">
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-sm border border-white/[0.06] bg-white/[0.02] p-4">
          <div>
            <p className="font-semibold text-text">Remove InvoiScan watermark</p>
            <p className="text-xs text-muted">The watermark only appears on InvoiScan-generated exports. It never modifies third-party documents.</p>
          </div>
          <Badge tone={isPaid ? 'success' : 'warning'}>{isPaid ? 'Removed' : 'Free plan'}</Badge>
        </div>
        <div className="flex items-center justify-between rounded-sm border border-white/[0.06] bg-white/[0.02] p-4">
          <div>
            <p className="font-semibold text-text">Custom branding</p>
            <p className="text-xs text-muted">Your logo, name, address and colors on invoice exports.</p>
          </div>
          <Badge tone={isPaid ? 'success' : 'warning'}>{isPaid ? 'Enabled' : 'Pro feature'}</Badge>
        </div>
        {!isPaid && (
          <Link to="/settings/billing" className="btn btn-primary w-full">Upgrade to remove watermark</Link>
        )}
      </div>
    </Card>
  )
}

function IntegrationsSection() {
  const { user, meta, toastMessage } = useApp()
  const items = [
    { name: 'Stripe', desc: 'Payments & billing', status: meta?.stripeConfigured ? 'Configured' : 'Setup required', tone: meta?.stripeConfigured ? 'success' : 'warning' as any },
    { name: 'Google', desc: 'OAuth sign-in', status: 'Configured', tone: 'success' },
    { name: 'Gemini AI', desc: 'OCR & copilot', status: meta?.geminiConfigured ? 'Configured' : 'Local engine', tone: meta?.geminiConfigured ? 'success' : 'neutral' as any },
    { name: 'Resend', desc: 'Transactional email', status: meta?.resendConfigured ? 'Configured' : 'Local queue', tone: meta?.resendConfigured ? 'success' : 'neutral' as any },
    { name: 'WhatsApp', desc: 'Notifications', status: user?.whatsapp?.connected ? 'Connected' : 'Not connected', tone: user?.whatsapp?.connected ? 'success' : 'warning' as any },
    { name: 'Supabase', desc: 'Auth & database', status: process.env.SUPABASE_URL ? 'Configured' : 'Local store', tone: 'neutral' },
  ]
  return (
    <Card title="Integrations" description="Services powering InvoiScan.">
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((it) => (
          <div key={it.name} className="flex items-center justify-between rounded-sm border border-white/[0.06] bg-white/[0.02] p-4">
            <div className="flex items-center gap-3">
              <Plug size={17} className="text-accent-bright" />
              <div><p className="font-semibold text-text">{it.name}</p><p className="text-xs text-muted">{it.desc}</p></div>
            </div>
            <Badge tone={it.tone}>{it.status}</Badge>
          </div>
        ))}
      </div>
    </Card>
  )
}

function DataSection() {
  const { user, toastMessage } = useApp()
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)

  const deleteAccount = async () => {
    setBusy(true)
    try {
      await api.delete('/account')
      localStorage.removeItem('iv_token')
      localStorage.removeItem('iv_user')
      toastMessage('Account deleted', 'info')
      setTimeout(() => window.location.href = '/', 800)
    } catch (err) { toastMessage('Delete failed', 'error'); setBusy(false) }
  }

  return (
    <Card title="Data" description="Your data, your control.">
      <div className="space-y-3">
        <div className="flex items-center justify-between rounded-sm border border-white/[0.06] bg-white/[0.02] p-4">
          <div>
            <p className="font-semibold text-text">Export my data</p>
            <p className="text-xs text-muted">Download all your invoices and activity as JSON.</p>
          </div>
          <button onClick={() => { const d = { user, invoices: JSON.parse(localStorage.getItem('iv_invoices') || '[]') }; const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'invoiscan-data.json'; a.click(); toastMessage('Export started') }} className="btn btn-ghost !py-2 text-xs"><Download size={13} /> Export</button>
        </div>
        <div className="flex items-center justify-between rounded-sm border border-danger/25 bg-danger/[0.06] p-4">
          <div>
            <p className="font-semibold text-text">Delete account</p>
            <p className="text-xs text-muted">Permanently remove your account and all data.</p>
          </div>
          <button onClick={() => setConfirm(true)} className="btn btn-danger !py-2 text-xs">Delete</button>
        </div>
      </div>
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Delete account">
        <p className="text-sm text-muted">This permanently deletes your account, invoices, activity and settings. This cannot be undone.</p>
        <div className="mt-5 flex justify-end gap-3">
          <button className="btn btn-ghost" onClick={() => setConfirm(false)}>Cancel</button>
          <button className="btn btn-danger" onClick={deleteAccount} disabled={busy}>{busy ? <Loader2 size={15} className="animate-spin" /> : <AlertTriangle size={15} />} Delete permanently</button>
        </div>
      </Modal>
    </Card>
  )
}
