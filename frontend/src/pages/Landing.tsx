import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowRight, UploadCloud, ScanLine, Sparkles, ShieldCheck, CheckCircle2, FileText,
  Zap, LineChart, Crown, Menu, X, Check, Timer, Trophy, Loader2, Wand2, Wallet, Lock, Medal,
} from 'lucide-react'
import { clsx } from 'clsx'
import { useApp } from '@/lib/store'
import { api } from '@/lib/api'
import { TOOLS } from '@/lib/tools'
import type { PlanDef, LeaderboardEntry } from '@/lib/types'
import { Wordmark, Logo, Badge, Reveal, CountUp } from '@/components/ui'
import { formatCountdown, formatMoney } from '@/lib/format'

const INTEGRATIONS = ['Stripe', 'Google', 'Resend', 'WhatsApp', 'Gemini', 'Supabase', 'US GAAP', 'IRS Forms', 'QuickBooks', 'Xero', 'Slack', 'Zapier']

const DEMO_STEPS = [
  { label: 'Upload', icon: UploadCloud, color: 'text-accent-bright' },
  { label: 'Scanning', icon: ScanLine, color: 'text-primary-bright' },
  { label: 'OCR', icon: FileText, color: 'text-accent-bright' },
  { label: 'AI Fields', icon: Sparkles, color: 'text-primary-bright' },
  { label: 'Validation', icon: ShieldCheck, color: 'text-accent-bright' },
  { label: 'Tax Check', icon: CheckCircle2, color: 'text-success' },
  { label: 'Duplicate Check', icon: CheckCircle2, color: 'text-success' },
  { label: 'Export', icon: CheckCircle2, color: 'text-success' },
]

export default function Landing() {
  const { user, meta, booting } = useApp()
  const navigate = useNavigate()
  const [mobileNav, setMobileNav] = useState(false)
  const [countdown, setCountdown] = useState(0)
  const [demoStep, setDemoStep] = useState(0)
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const endsAt = meta?.saleEndsAt || Date.now() + 6 * 86400000
    const tick = () => setCountdown(Math.max(0, endsAt - Date.now()))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [meta])

  useEffect(() => {
    api.get<{ leaderboard: LeaderboardEntry[] }>('/leaderboard').then((r) => setLeaderboard(r.leaderboard)).catch(() => {})
  }, [])

  useEffect(() => {
    const id = setInterval(() => setDemoStep((s) => (s + 1) % (DEMO_STEPS.length + 4)), 900)
    return () => clearInterval(id)
  }, [])

  const go = (path: string) => (user ? navigate(path) : navigate('/auth/signup'))
  const cta = user ? 'Open Dashboard' : 'Start Free'

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className={clsx('fixed inset-x-0 top-0 z-50 transition-all duration-300', scrolled ? 'glass bg-ink-bg/80 py-3' : 'bg-transparent py-5')}>
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" aria-label="InvoiScan home"><Wordmark /></Link>
          <nav className="hidden items-center gap-7 text-sm font-medium text-muted lg:flex" aria-label="Primary">
            <a href="#tools" className="transition-colors hover:text-text">Tools</a>
            <a href="#how" className="transition-colors hover:text-text">How it works</a>
            <a href="#pricing" className="transition-colors hover:text-text">Pricing</a>
            <a href="#leaderboard" className="transition-colors hover:text-text">Leaderboard</a>
          </nav>
          <div className="hidden items-center gap-3 lg:flex">
            {user ? (
              <Link to="/dashboard" className="btn btn-primary !py-2 text-xs">{cta} <ArrowRight size={14} /></Link>
            ) : (
              <>
                <Link to="/auth/login" className="btn btn-ghost !py-2 text-xs">Sign in</Link>
                <Link to="/auth/signup" className="btn btn-primary !py-2 text-xs">{cta} <ArrowRight size={14} /></Link>
              </>
            )}
          </div>
          <button className="rounded-md p-2 text-muted lg:hidden" onClick={() => setMobileNav(true)} aria-label="Open navigation">
            <Menu size={22} />
          </button>
        </div>
      </header>

      {/* Mobile nav */}
      <AnimatePresence>
        {mobileNav && (
          <>
            <motion.div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm" onClick={() => setMobileNav(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            <motion.div className="fixed inset-y-0 right-0 z-[60] flex w-[280px] flex-col bg-ink-panel p-6" initial={{ x: 320 }} animate={{ x: 0 }} exit={{ x: 320 }} transition={{ type: 'spring', damping: 28, stiffness: 300 }}>
              <div className="mb-8 flex items-center justify-between">
                <Wordmark />
                <button onClick={() => setMobileNav(false)} aria-label="Close" className="rounded-md p-1.5 text-muted"><X size={20} /></button>
              </div>
              <nav className="flex flex-col gap-4 text-base font-medium" onClick={() => setMobileNav(false)}>
                <a href="#tools" className="text-muted hover:text-text">Tools</a>
                <a href="#how" className="text-muted hover:text-text">How it works</a>
                <a href="#pricing" className="text-muted hover:text-text">Pricing</a>
                <a href="#leaderboard" className="text-muted hover:text-text">Leaderboard</a>
              </nav>
              <div className="mt-auto flex flex-col gap-3">
                <Link to="/auth/login" className="btn btn-ghost">Sign in</Link>
                <Link to="/auth/signup" className="btn btn-primary">{cta} <ArrowRight size={16} /></Link>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Hero */}
      <section className="relative pt-32 pb-16 lg:pt-44 lg:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-14 lg:grid-cols-2">
            <div>
              <Reveal>
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary-bright">
                  <Sparkles size={13} /> AI-powered invoicing for small business
                </div>
              </Reveal>
              <Reveal delay={80}>
                <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-text sm:text-5xl lg:text-6xl">
                  Turn invoices into <span className="text-gradient">intelligence</span>.
                </h1>
              </Reveal>
              <Reveal delay={160}>
                <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
                  InvoiScan extracts every detail from your invoices and receipts with AI, checks them for errors,
                  and gives you 20 premium tools to run your small business like a pro.
                </p>
              </Reveal>
              <Reveal delay={240}>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button onClick={() => go('/dashboard')} className="btn btn-primary btn-magnetic !px-6 !py-3 text-sm">
                    {cta} <ArrowRight size={16} />
                  </button>
                  <a href="#how" className="btn btn-ghost !px-6 !py-3 text-sm">See how it works</a>
                </div>
              </Reveal>
              <Reveal delay={320}>
                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
                  <span className="flex items-center gap-2"><Check size={15} className="text-success" /> Free 3 credits / month</span>
                  <span className="flex items-center gap-2"><Check size={15} className="text-success" /> No credit card required</span>
                  <span className="flex items-center gap-2"><Check size={15} className="text-success" /> 20 tools included</span>
                </div>
              </Reveal>
            </div>

            {/* Demo autoplay */}
            <Reveal delay={200}>
              <div className="relative">
                <div className="absolute -inset-8 rounded-full bg-primary/20 blur-3xl" aria-hidden="true" />
                <div className="relative rounded-md border border-white/10 bg-ink-card/80 p-6 shadow-glass backdrop-blur-xl">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Logo size={22} />
                      <span className="text-sm font-bold text-text">Invoice_1743.pdf</span>
                    </div>
                    <Badge tone="primary">OCR</Badge>
                  </div>
                  <div className="mb-5 flex items-center gap-1.5">
                    {DEMO_STEPS.map((s, i) => (
                      <div key={s.label} className="flex flex-1 flex-col items-center gap-1.5" title={s.label}>
                        <div className={clsx('flex h-8 w-8 items-center justify-center rounded-full border transition-all duration-300', i < demoStep ? 'border-primary/40 bg-primary/20 ' + s.color : i === demoStep ? 'border-accent/60 bg-accent/10 animate-pulse' : 'border-white/10 bg-white/[0.03] text-muted/40')}>
                          <s.icon size={14} className={i <= demoStep ? s.color : 'text-muted/40'} />
                        </div>
                        <span className="hidden text-[9px] font-medium text-muted sm:block">{s.label}</span>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-2.5">
                    <AnimatePresence mode="wait">
                      <motion.div key={demoStep} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
                        <div className="rounded-sm border border-white/8 bg-white/[0.03] p-4">
                          <div className="mb-3 flex items-center justify-between">
                            <span className="text-xs text-muted">{DEMO_STEPS[demoStep < DEMO_STEPS.length ? demoStep : DEMO_STEPS.length - 1].label} invoice fields…</span>
                            <span className="flex items-center gap-1.5 text-[10px] text-success"><span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" /> live</span>
                          </div>
                          <div className="grid grid-cols-2 gap-3 text-xs">
                            <div><p className="text-muted">Vendor</p><p className="mt-0.5 font-semibold text-text">Nova Design Co.</p></div>
                            <div><p className="text-muted">Invoice #</p><p className="mt-0.5 font-semibold text-text">INV-2026-1743</p></div>
                            <div><p className="text-muted">Date</p><p className="mt-0.5 font-semibold text-text">Jul 28, 2026</p></div>
                            <div><p className="text-muted">Total</p><p className="mt-0.5 font-semibold text-text">$1,247.50</p></div>
                          </div>
                          <div className="mt-3">
                            <div className="mb-1 flex justify-between text-[10px] text-muted"><span>Confidence</span><span className="text-accent-bright">98%</span></div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                              <motion.div className="h-full rounded-full bg-brand-gradient" initial={{ width: 0 }} animate={{ width: '98%' }} transition={{ duration: 1.4 }} />
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Integrations marquee */}
      <section className="border-y border-white/[0.06] bg-ink-panel/40 py-5">
        <div className="mx-auto max-w-7xl overflow-hidden px-4">
          <p className="mb-3 text-center text-[11px] font-semibold uppercase tracking-widest text-muted">Connects with your stack</p>
          <div className="relative">
            <div className="flex w-max animate-[marquee_28s_linear_infinite] gap-10" style={{ animation: 'marquee 28s linear infinite' }}>
              {[...INTEGRATIONS, ...INTEGRATIONS].map((name, i) => (
                <span key={i} className="flex items-center gap-2 whitespace-nowrap text-sm font-semibold text-muted/70">
                  <span className="h-2 w-2 rounded-full bg-brand-gradient" /> {name}
                </span>
              ))}
            </div>
          </div>
        </div>
        <style>{`@keyframes marquee { from { transform: translateX(0) } to { transform: translateX(-50%) } }`}</style>
      </section>

      {/* Tools */}
      <section id="tools" className="py-20 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold tracking-tight text-text lg:text-4xl">20 tools. One workspace.</h2>
            <p className="mt-3 text-muted">Extract, create, check, calculate and manage — everything a small business needs to get paid faster and stay on top of finances.</p>
          </Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TOOLS.slice(0, 8).map((t, i) => (
              <Reveal key={t.id} delay={(i % 4) * 70}>
                <button onClick={() => go(`/tools/${t.slug}`)} className="tool-card glass-card group flex h-full w-full flex-col rounded-md p-5 text-left">
                  <div className="tool-glow" aria-hidden="true" />
                  <div className="mb-4 flex items-start justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-sm bg-brand-gradient/15 text-primary-bright transition-transform duration-300 group-hover:scale-110">
                      <Zap size={20} />
                    </span>
                    <Badge tone={t.mode === 'AI' ? 'primary' : t.mode === 'Premium' ? 'warning' : 'muted'}>{t.mode}</Badge>
                  </div>
                  <h3 className="mb-1.5 text-sm font-bold text-text">{t.name}</h3>
                  <p className="flex-1 text-xs leading-relaxed text-muted">{t.description}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-accent-bright opacity-0 transition-opacity group-hover:opacity-100">
                    Open <ArrowRight size={12} />
                  </span>
                </button>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-10 text-center">
            <button onClick={() => go('/tools')} className="btn btn-ghost">Browse all 20 tools <ArrowRight size={15} /></button>
          </Reveal>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="border-y border-white/[0.06] bg-ink-panel/30 py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold tracking-tight text-text lg:text-4xl">Three steps to get paid</h2>
            <p className="mt-3 text-muted">No spreadsheets, no manual data entry, no chasing errors.</p>
          </Reveal>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {[
              { icon: UploadCloud, title: 'Upload any invoice', text: 'PDF, PNG, JPG, JPEG or TIFF up to 10 MB. Drag & drop, picker or mobile upload.' },
              { icon: ScanLine, title: 'AI extracts everything', text: 'Vendor, invoice number, dates, line items, subtotal, tax, discount, total — with confidence scores.' },
              { icon: Wallet, title: 'Export & get paid', text: 'Export JSON, CSV or PDF, mark invoices paid, and let AI write follow-ups for overdue ones.' },
            ].map((step, i) => (
              <Reveal key={step.title} delay={i * 120}>
                <div className="glass-card relative h-full rounded-md p-7">
                  <span className="absolute -top-3 left-7 rounded-full bg-brand-gradient px-2.5 py-0.5 text-xs font-bold text-white">0{i + 1}</span>
                  <step.icon size={30} className="mb-4 text-accent-bright" />
                  <h3 className="mb-2 text-lg font-bold text-text">{step.title}</h3>
                  <p className="text-sm leading-relaxed text-muted">{step.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold tracking-tight text-text lg:text-4xl">Simple, honest pricing</h2>
            <p className="mt-3 text-muted">Start free. Upgrade when you’re ready. No hidden fees, no fake urgency.</p>
          </Reveal>
          {countdown > 0 && (
            <Reveal className="mt-8 flex justify-center">
              <div className="flex items-center gap-3 rounded-full border border-primary/30 bg-primary/10 px-5 py-2 text-sm font-semibold text-primary-bright">
                <Timer size={16} /> Introductory pricing ends in <span className="font-mono tabular-nums">{formatCountdown(countdown)}</span>
              </div>
            </Reveal>
          )}
          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {(meta?.plans || []).map((plan: PlanDef, i) => {
              const featured = plan.id === '14day' || plan.id === 'monthly'
              return (
                <Reveal key={plan.id} delay={i * 90}>
                  <div className={clsx('relative flex h-full flex-col rounded-md p-6', featured ? 'border-anim shadow-glow' : 'glass-card')}>
                    {plan.discountPct && (
                      <Badge tone="primary" className="absolute -top-2.5 right-5">{plan.discountPct}% OFF</Badge>
                    )}
                    {plan.renews && <Crown size={18} className="absolute -top-3 left-6 text-warning" />}
                    <h3 className="text-base font-bold text-text">{plan.name}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{plan.description}</p>
                    <div className="mt-5 flex items-end gap-2">
                      <span className="text-3xl font-extrabold text-text">{plan.price === 0 ? '$0' : `$${plan.price.toFixed(2)}`}</span>
                      {plan.originalPrice ? (
                        <span className="mb-1 text-sm text-muted line-through">${plan.originalPrice.toFixed(2)}</span>
                      ) : null}
                    </div>
                    <p className="text-xs text-muted">{plan.period === 'once' ? 'one-time' : 'per month'}</p>
                    <ul className="mt-5 flex-1 space-y-2 text-sm">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-2 text-muted">
                          <Check size={15} className="mt-0.5 shrink-0 text-success" /> {f}
                        </li>
                      ))}
                    </ul>
                    <button onClick={() => go('/settings/billing')} className={clsx('btn mt-6 w-full', featured ? 'btn-primary' : 'btn-ghost')}>
                      {plan.price === 0 ? 'Start Free' : `Choose ${plan.name}`}
                    </button>
                  </div>
                </Reveal>
              )
            })}
          </div>
        </div>
      </section>

      {/* Stats strip */}
      <section className="border-y border-white/[0.06] bg-ink-panel/30 py-14">
        <div className="mx-auto grid max-w-5xl grid-cols-2 gap-8 px-4 text-center md:grid-cols-4">
          {[
            { value: 20, label: 'Premium tools', suffix: '' },
            { value: 3, label: 'Free credits / month', suffix: '' },
            { value: 10, label: 'MB max upload', suffix: 'MB' },
            { value: 98, label: 'Avg. extraction confidence', suffix: '%' },
          ].map((s) => (
            <div key={s.label}>
              <CountUp value={s.value} format={(n) => `${Math.round(n).toLocaleString()}${s.suffix}`} className="text-3xl font-extrabold text-gradient" />
              <p className="mt-1 text-sm text-muted">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Leaderboard */}
      <section id="leaderboard" className="py-20 lg:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center">
            <h2 className="flex items-center justify-center gap-2 text-2xl font-extrabold text-text lg:text-3xl"><Trophy size={26} className="text-warning" /> Top processors</h2>
            <p className="mt-2 text-sm text-muted">Ranked by invoices processed this period. Names and counts only — privacy first.</p>
          </Reveal>
          <Reveal className="mt-8 overflow-hidden rounded-md glass">
            <div className="grid grid-cols-[48px_1fr_90px] border-b border-white/10 bg-white/[0.03] px-5 py-3 text-xs font-semibold uppercase tracking-wide text-muted">
              <span>Rank</span><span>Member</span><span className="text-right">Invoices</span>
            </div>
            <ul>
              {leaderboard.slice(0, 10).map((entry, i) => (
                <li key={entry.rank} className={clsx('grid grid-cols-[48px_1fr_90px] items-center px-5 py-3 text-sm', i < 3 && 'bg-primary/[0.05]')}>
                  <span className={clsx('inline-flex items-center gap-1 font-bold', i === 0 ? 'text-warning' : i === 1 ? 'text-text' : i === 2 ? 'text-accent-bright' : 'text-muted')}>
                    {entry.rank <= 3 ? <Medal size={16} className={i === 0 ? 'text-warning' : i === 1 ? 'text-slate-300' : 'text-amber-600'} /> : <span className="text-xs">#{entry.rank}</span>}
                  </span>
                  <span className="font-medium text-text">{entry.name}</span>
                  <span className="text-right font-semibold text-muted">{entry.count.toLocaleString()}</span>
                </li>
              ))}
              {leaderboard.length === 0 && (
                <li className="px-5 py-8 text-center text-sm text-muted">No activity yet — be the first to process an invoice!</li>
              )}
            </ul>
          </Reveal>
          {user && (
            <div className="mt-6 text-center">
              <Link to="/leaderboard" className="text-sm font-semibold text-accent-bright hover:underline">View full leaderboard <ArrowRight size={13} className="inline" /></Link>
            </div>
          )}
        </div>
      </section>

      {/* Final CTA */}
      <section className="pb-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="border-anim relative overflow-hidden rounded-lg p-10 text-center lg:p-14">
              <div className="absolute -inset-10 bg-primary/10 blur-3xl" aria-hidden="true" />
              <Lock size={26} className="mx-auto mb-4 text-accent-bright" />
              <h2 className="text-2xl font-extrabold text-text lg:text-4xl">Your finances deserve better.</h2>
              <p className="mx-auto mt-3 max-w-xl text-muted">Join the small businesses that let InvoiScan handle the paperwork so they can focus on growth.</p>
              <button onClick={() => go('/dashboard')} className="btn btn-primary mt-8 !px-8 !py-3.5 text-sm">{cta} <ArrowRight size={16} /></button>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.06] bg-ink-panel/40 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 sm:px-6 lg:flex-row lg:px-8">
          <Wordmark />
          <p className="text-xs text-muted">© {new Date().getFullYear()} InvoiScan.ai — Made for small business.</p>
          <div className="flex items-center gap-5 text-xs text-muted">
            <Link to="/settings" className="hover:text-text">Privacy</Link>
            <Link to="/settings" className="hover:text-text">Terms</Link>
            <Link to="/auth/login" className="hover:text-text">Sign in</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
