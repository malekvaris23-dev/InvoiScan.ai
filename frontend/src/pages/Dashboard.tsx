import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  UploadCloud, FileText, DollarSign, TrendingUp, TrendingDown, Wallet, ArrowUpRight,
  Receipt, Activity, Sparkles, ArrowRight, AlertTriangle, Download,
} from 'lucide-react'
import { useApp } from '@/lib/store'
import { api } from '@/lib/api'
import type { Invoice, ActivityItem } from '@/lib/types'
import { CountUp, Reveal, Badge, Progress, Skeleton, EmptyState, Avatar } from '@/components/ui'
import { formatMoney, formatDate, timeAgo, planLabel } from '@/lib/format'
import { TOOLS, POPULAR_TOOL_IDS, toolById } from '@/lib/tools'
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts'

const COLORS = ['#A855F7', '#06B6D4', '#22C55E', '#F59E0B', '#C084FC']

function KpiCard({ label, value, sub, icon: Icon, tone, delay }: {
  label: string; value: number | string; sub?: string; icon: any; tone: string; delay: number
}) {
  return (
    <Reveal delay={delay}>
      <div className="glass-card group relative overflow-hidden rounded-md p-5">
        <div className={`absolute -right-4 -top-4 h-20 w-20 rounded-full opacity-20 blur-2xl ${tone}`} aria-hidden="true" />
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
            <p className="mt-2 text-2xl font-extrabold text-text">
              {typeof value === 'number' ? <CountUp value={value} format={(n) => (Math.abs(n) >= 1000 ? n.toLocaleString(undefined, { maximumFractionDigits: 0 }) : n.toFixed(2))} /> : value}
            </p>
            {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
          </div>
          <span className={`flex h-10 w-10 items-center justify-center rounded-sm bg-white/[0.05] ${tone}`}>
            <Icon size={18} />
          </span>
        </div>
      </div>
    </Reveal>
  )
}

export default function Dashboard() {
  const { user, meta, activity, pushActivity, toastMessage } = useApp()
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([api.get<{ invoices: Invoice[] }>('/invoices')])
      .then(([r]) => { setInvoices(r.invoices); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const stats = useMemo(() => {
    const processed = invoices.filter((i) => i.status !== 'Failed' && i.amount !== undefined)
    const revenue = processed.filter((i) => ['Paid', 'Processed', 'Pending', 'Overdue'].includes(i.status)).reduce((a, i) => a + (i.amount || 0), 0)
    const expenses = processed.filter((i) => i.status === 'Paid').reduce((a, i) => a + (i.amount || 0), 0) * 0.62
    const outstanding = invoices.filter((i) => ['Pending', 'Overdue'].includes(i.status)).reduce((a, i) => a + (i.amount || 0), 0)
    const profit = revenue - expenses
    return { total: invoices.length, revenue, expenses, profit, outstanding, cashflow: revenue - outstanding }
  }, [invoices])

  const cashflowData = useMemo(() => {
    const byMonth: Record<string, number> = {}
    invoices.forEach((i) => {
      if (i.extractedAt && i.amount !== undefined) {
        const key = new Date(i.extractedAt).toLocaleString(undefined, { month: 'short' })
        byMonth[key] = (byMonth[key] || 0) + i.amount
      }
    })
    return Object.entries(byMonth).slice(-6).map(([m, v]) => ({ month: m, value: Math.round(v) }))
  }, [invoices])

  const statusData = useMemo(() => {
    const map: Record<string, number> = {}
    invoices.forEach((i) => { map[i.status] = (map[i.status] || 0) + 1 })
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [invoices])

  const recommended = useMemo(() => {
    const ids = new Set(POPULAR_TOOL_IDS)
    const recent = invoices.map((i) => i.vendor).filter(Boolean)
    return TOOLS.filter((t) => ids.has(t.id))
      .map((t) => ({ ...t, score: (t.popular ? 2 : 0) + (t.mode === 'AI' ? 1 : 0) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
  }, [invoices])

  const remaining = user?.credits.remaining
  const isUnlimited = remaining === 'Unlimited' || remaining === Infinity || (typeof remaining === 'number' && !Number.isFinite(remaining))

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28 rounded-md" />)}
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-72 rounded-md" />
          <Skeleton className="h-72 rounded-md" />
          <Skeleton className="h-72 rounded-md" />
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-text">Dashboard</h1>
          <p className="mt-1 text-sm text-muted">
            {user?.plan === 'free' ? (
              <>{isUnlimited ? 'Unlimited credits' : `${user?.credits.remaining} of ${user?.credits.limit} free credits left`} · resets {formatDate(user?.credits.resetsAt)}</>
            ) : (
              <>You're on <span className="font-semibold text-primary-bright">{planLabel(user?.plan || '')}</span> — unlimited credits</>
            )}
          </p>
        </div>
        <div className="flex gap-3">
          <Link to="/upload" className="btn btn-primary"><UploadCloud size={16} /> Upload Invoice</Link>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Revenue" value={stats.revenue} sub="Processed + pending + overdue" icon={DollarSign} tone="text-success" delay={0} />
        <KpiCard label="Expenses" value={stats.expenses} sub="Estimated from paid invoices" icon={TrendingDown} tone="text-warning" delay={60} />
        <KpiCard label="Profit" value={stats.profit} sub="Revenue minus expenses" icon={TrendingUp} tone="text-primary-bright" delay={120} />
        <KpiCard label="Outstanding" value={stats.outstanding} sub="Awaiting payment" icon={AlertTriangle} tone="text-danger" delay={180} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard label="Invoices" value={stats.total} sub="All time" icon={FileText} tone="text-accent-bright" delay={0} />
        <KpiCard label="Cash flow" value={stats.cashflow} sub="Revenue − outstanding" icon={Wallet} tone="text-cyan-300" delay={60} />
        <KpiCard label="Credits left" value={isUnlimited ? '∞' : (user?.credits.remaining as number) || 0} sub={user?.plan === 'free' ? `of ${user?.credits.limit} this month` : 'Unlimited on Pro'} icon={Activity} tone="text-primary-bright" delay={120} />
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Reveal className="lg:col-span-2">
          <div className="glass-card rounded-md p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-bold text-text">Cash flow trend</h2>
              <Badge tone="accent">6 months</Badge>
            </div>
            {cashflowData.length ? (
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={cashflowData} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
                    <defs>
                      <linearGradient id="cf" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#A855F7" stopOpacity={0.5} />
                        <stop offset="100%" stopColor="#06B6D4" stopOpacity={0.05} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ background: '#1B1F29', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 14, fontSize: 12 }} />
                    <Area type="monotone" dataKey="value" stroke="#A855F7" strokeWidth={2.5} fill="url(#cf)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : <EmptyState icon={<TrendingUp size={22} />} title="No cash flow data yet" description="Upload an invoice to start tracking your cash flow trend." />}
          </div>
        </Reveal>

        <Reveal delay={80}>
          <div className="glass-card rounded-md p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-bold text-text">Payment status</h2>
              <Badge tone="primary">{invoices.length} invoices</Badge>
            </div>
            {statusData.length ? (
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                      {statusData.map((entry, idx) => <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: '#1B1F29', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 14, fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {statusData.slice(0, 4).map((s, i) => (
                    <span key={s.name} className="flex items-center gap-1.5 text-[11px] text-muted">
                      <span className="h-2 w-2 rounded-full" style={{ background: COLORS[i % COLORS.length] }} /> {s.name} · {s.value}
                    </span>
                  ))}
                </div>
              </div>
            ) : <EmptyState icon={<Receipt size={22} />} title="Nothing to chart yet" description="Processed invoices will show up here by status." />}
          </div>
        </Reveal>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Recent invoices */}
        <Reveal className="lg:col-span-2">
          <div className="glass-card rounded-md p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-bold text-text">Recent invoices</h2>
              <Link to="/invoices" className="text-xs font-semibold text-accent-bright hover:underline">View all <ArrowRight size={12} className="inline" /></Link>
            </div>
            {invoices.length === 0 ? (
              <EmptyState
                icon={<UploadCloud size={22} />}
                title="No invoices yet"
                description="Upload your first PDF, PNG, JPG or TIFF invoice to see the magic."
                action={<Link to="/upload" className="btn btn-primary">Upload Invoice</Link>}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="tbl w-full min-w-[520px]">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th>Invoice</th><th>Vendor</th><th>Date</th><th>Amount</th><th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.slice(0, 6).map((inv) => (
                      <tr key={inv.id} className="border-b border-white/[0.04] transition-colors hover:bg-white/[0.03]">
                        <td className="font-medium">
                          <Link to={`/invoices/${inv.id}`} className="hover:text-accent-bright">{inv.invoiceNumber || inv.fileName}</Link>
                        </td>
                        <td className="text-muted">{inv.vendor || '—'}</td>
                        <td className="text-muted">{formatDate(inv.date)}</td>
                        <td className="font-semibold">{formatMoney(inv.amount, inv.currency)}</td>
                        <td>
                          <Badge tone={inv.status === 'Paid' ? 'success' : inv.status === 'Overdue' ? 'danger' : inv.status === 'Processing' ? 'warning' : 'neutral'}>{inv.status}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Reveal>

        {/* Activity */}
        <Reveal delay={80}>
          <div className="glass-card rounded-md p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-bold text-text">Activity</h2>
              <Activity size={16} className="text-muted" />
            </div>
            {activity.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">Your activity will appear here.</p>
            ) : (
              <ul className="space-y-3">
                {activity.slice(0, 8).map((a) => (
                  <li key={a.id} className="flex items-start gap-3">
                    <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${a.type === 'billing' ? 'bg-primary/15 text-primary-bright' : a.type === 'invoice' ? 'bg-accent/15 text-accent-bright' : 'bg-white/[0.06] text-muted'}`}>
                      {a.type === 'billing' ? <Wallet size={13} /> : a.type === 'invoice' ? <Receipt size={13} /> : <Activity size={13} />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm text-text">{a.text}</p>
                      <p className="text-[11px] text-muted">{timeAgo(a.at)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Reveal>
      </div>

      {/* Recommended tools */}
      <Reveal>
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold text-text">Recommended tools</h2>
            <Link to="/tools" className="text-xs font-semibold text-accent-bright hover:underline">All 20 tools <ArrowRight size={12} className="inline" /></Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recommended.map((t, i) => (
              <motion.div key={t.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
                <Link to={`/tools/${t.slug}`} className="tool-card glass-card group flex h-full flex-col rounded-md p-5">
                  <div className="tool-glow" aria-hidden="true" />
                  <div className="mb-3 flex items-start justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-sm bg-brand-gradient/15 text-primary-bright"><Sparkles size={18} /></span>
                    <Badge tone={t.mode === 'AI' ? 'primary' : 'muted'}>{t.mode}</Badge>
                  </div>
                  <h3 className="text-sm font-bold text-text">{t.name}</h3>
                  <p className="mt-1 flex-1 text-xs text-muted">{t.benefit}</p>
                  <span className="mt-3 text-xs font-semibold text-accent-bright">Open <ArrowRight size={11} className="inline" /></span>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </Reveal>
    </div>
  )
}
