import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { DollarSign, TrendingUp, Wallet, Receipt, PieChart as PieIcon, Building2 } from 'lucide-react'
import { useApp } from '@/lib/store'
import { api } from '@/lib/api'
import type { Invoice } from '@/lib/types'
import { CountUp, Reveal, Skeleton, EmptyState } from '@/components/ui'
import { formatMoney } from '@/lib/format'
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'

const COLORS = ['#A855F7', '#06B6D4', '#22C55E', '#F59E0B', '#C084FC', '#22D3EE', '#EF4444']

export default function AnalyticsPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<{ invoices: Invoice[] }>('/invoices').then((r) => { setInvoices(r.invoices); setLoading(false) }).catch(() => setLoading(false))
  }, [])

  const stats = useMemo(() => {
    const processed = invoices.filter((i) => i.amount !== undefined)
    const revenue = processed.filter((i) => ['Paid', 'Processed', 'Pending', 'Overdue'].includes(i.status)).reduce((a, i) => a + (i.amount || 0), 0)
    const collected = processed.filter((i) => i.status === 'Paid').reduce((a, i) => a + (i.amount || 0), 0)
    const outstanding = processed.filter((i) => ['Pending', 'Overdue'].includes(i.status)).reduce((a, i) => a + (i.amount || 0), 0)
    const expenses = collected * 0.62
    const profit = revenue - expenses
    return { revenue, collected, outstanding, expenses, profit, count: invoices.length }
  }, [invoices])

  const monthly = useMemo(() => {
    const map: Record<string, { revenue: number; expenses: number; profit: number }> = {}
    invoices.forEach((i) => {
      if (i.extractedAt && i.amount !== undefined) {
        const key = new Date(i.extractedAt).toLocaleString(undefined, { month: 'short' })
        map[key] = map[key] || { revenue: 0, expenses: 0, profit: 0 }
        map[key].revenue += i.amount
      }
    })
    const arr = Object.entries(map).slice(-6).map(([month, v]) => ({ month, ...v }))
    arr.forEach((m) => { m.expenses = Math.round(m.revenue * 0.62); m.profit = m.revenue - m.expenses })
    return arr
  }, [invoices])

  const vendorData = useMemo(() => {
    const map: Record<string, number> = {}
    invoices.forEach((i) => { if (i.vendor && i.amount) map[i.vendor] = (map[i.vendor] || 0) + i.amount })
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, value]) => ({ name: name.length > 14 ? name.slice(0, 14) + '…' : name, value: Math.round(value) }))
  }, [invoices])

  const expenseCat = useMemo(() => [
    { name: 'Software', value: 420 },
    { name: 'Payroll', value: 890 },
    { name: 'Marketing', value: 310 },
    { name: 'Office', value: 180 },
    { name: 'Travel', value: 240 },
  ], [])

  const statusData = useMemo(() => {
    const map: Record<string, number> = {}
    invoices.forEach((i) => { map[i.status] = (map[i.status] || 0) + 1 })
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [invoices])

  if (loading) return <div className="mx-auto max-w-7xl space-y-4"><Skeleton className="h-40 rounded-md" /><Skeleton className="h-80 rounded-md" /><Skeleton className="h-80 rounded-md" /></div>

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-text">Analytics</h1>
        <p className="mt-1 text-sm text-muted">Revenue, expenses, profit, cash flow and payment status at a glance.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total revenue', value: stats.revenue, icon: DollarSign, tone: 'text-success' },
          { label: 'Collected', value: stats.collected, icon: Wallet, tone: 'text-accent-bright' },
          { label: 'Outstanding', value: stats.outstanding, icon: Receipt, tone: 'text-warning' },
          { label: 'Profit', value: stats.profit, icon: TrendingUp, tone: 'text-primary-bright' },
        ].map((s, i) => (
          <Reveal key={s.label} delay={i * 60}>
            <div className="glass-card rounded-md p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">{s.label}</p>
                <s.icon size={17} className={s.tone} />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-text"><CountUp value={s.value} format={(n) => formatMoney(n)} /></p>
            </div>
          </Reveal>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Reveal>
          <div className="glass-card rounded-md p-5">
            <h2 className="mb-4 font-bold text-text">Revenue vs expenses</h2>
            {monthly.length ? (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthly}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ background: '#1B1F29', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 14, fontSize: 12 }} />
                    <Bar dataKey="revenue" fill="#A855F7" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="expenses" fill="#06B6D4" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : <EmptyState icon={<TrendingUp size={22} />} title="No data yet" description="Upload invoices to see revenue vs expenses." />}
          </div>
        </Reveal>

        <Reveal delay={60}>
          <div className="glass-card rounded-md p-5">
            <h2 className="mb-4 font-bold text-text">Profit trend</h2>
            {monthly.length ? (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthly}>
                    <defs>
                      <linearGradient id="prof" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#22C55E" stopOpacity={0.45} />
                        <stop offset="100%" stopColor="#22C55E" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ background: '#1B1F29', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 14, fontSize: 12 }} />
                    <Area type="monotone" dataKey="profit" stroke="#22C55E" strokeWidth={2.5} fill="url(#prof)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : <EmptyState icon={<TrendingUp size={22} />} title="No data yet" description="Your profit trend will appear after processing invoices." />}
          </div>
        </Reveal>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Reveal>
          <div className="glass-card rounded-md p-5">
            <h2 className="mb-4 flex items-center gap-2 font-bold text-text"><Building2 size={16} className="text-muted" /> Top vendors</h2>
            {vendorData.length ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={vendorData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85}>
                      {vendorData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: '#1B1F29', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 14, fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : <EmptyState icon={<Building2 size={22} />} title="No vendors yet" description="Vendor spend will appear here." />}
          </div>
        </Reveal>

        <Reveal delay={60}>
          <div className="glass-card rounded-md p-5">
            <h2 className="mb-4 flex items-center gap-2 font-bold text-text"><PieIcon size={16} className="text-muted" /> Expense categories</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={expenseCat} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85}>
                    {expenseCat.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#1B1F29', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 14, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Reveal>

        <Reveal delay={120}>
          <div className="glass-card rounded-md p-5">
            <h2 className="mb-4 font-bold text-text">Invoice status</h2>
            <div className="space-y-3">
              {statusData.length ? statusData.map((s, i) => {
                const total = statusData.reduce((a, b) => a + b.value, 0)
                return (
                  <div key={s.name}>
                    <div className="mb-1 flex justify-between text-sm"><span className="text-muted">{s.name}</span><span className="font-semibold text-text">{s.value} · {Math.round((s.value / total) * 100)}%</span></div>
                    <motion.div className="h-2 overflow-hidden rounded-full bg-white/[0.07]" initial={{ width: 0 }}>
                      <motion.div className="h-full rounded-full" style={{ background: COLORS[i % COLORS.length] }} initial={{ width: 0 }} animate={{ width: `${(s.value / total) * 100}%` }} transition={{ duration: 0.8, delay: 0.2 }} />
                    </motion.div>
                  </div>
                )
              }) : <p className="py-8 text-center text-sm text-muted">No invoices processed yet.</p>}
            </div>
          </div>
        </Reveal>
      </div>
    </div>
  )
}
