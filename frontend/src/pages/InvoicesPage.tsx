import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FileText, UploadCloud, Search, Download, Filter, Inbox } from 'lucide-react'
import { useApp } from '@/lib/store'
import { api } from '@/lib/api'
import type { Invoice, InvoiceStatus } from '@/lib/types'
import { Badge, Skeleton, EmptyState } from '@/components/ui'
import { formatMoney, formatDate } from '@/lib/format'

const STATUS_TONE: Record<InvoiceStatus, 'success' | 'warning' | 'neutral' | 'danger' | 'primary' | 'muted' | 'accent'> = {
  Draft: 'muted',
  Processing: 'warning',
  Processed: 'accent',
  Paid: 'success',
  Pending: 'primary',
  Overdue: 'danger',
  Failed: 'danger',
}

export default function InvoicesPage() {
  const { toastMessage } = useApp()
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<string>('all')

  const load = () => {
    setLoading(true)
    api.get<{ invoices: Invoice[] }>('/invoices').then((r) => { setInvoices(r.invoices); setLoading(false) }).catch(() => setLoading(false))
  }
  useEffect(load, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return invoices.filter((i) => {
      const matchQ = !q || (i.vendor || '').toLowerCase().includes(q) || (i.invoiceNumber || '').toLowerCase().includes(q) || i.fileName.toLowerCase().includes(q)
      const matchS = status === 'all' || i.status === status
      return matchQ && matchS
    })
  }, [invoices, query, status])

  const statuses = ['all', ...Array.from(new Set(invoices.map((i) => i.status)))]

  if (loading) return (
    <div className="mx-auto max-w-7xl space-y-4">
      <Skeleton className="h-10 w-48 rounded-md" />
      <Skeleton className="h-16 rounded-md" />
      {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14 rounded-md" />)}
    </div>
  )

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-text">Invoices</h1>
          <p className="mt-1 text-sm text-muted">{invoices.length} total · {invoices.filter((i) => i.status === 'Overdue').length} overdue</p>
        </div>
        <Link to="/upload" className="btn btn-primary"><UploadCloud size={16} /> Upload invoice</Link>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by vendor, invoice # or file name…" className="input !pl-10" aria-label="Search invoices" />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto">
          <Filter size={15} className="shrink-0 text-muted" />
          {statuses.map((s) => (
            <button key={s} onClick={() => setStatus(s)} className={`chip shrink-0 ${status === s ? '!border-primary/50 !text-text' : ''}`}>{s}</button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Inbox size={24} />}
          title={invoices.length === 0 ? 'No invoices yet' : 'No matching invoices'}
          description={invoices.length === 0 ? 'Upload your first invoice to get started.' : 'Try a different search or filter.'}
          action={invoices.length === 0 ? <Link to="/upload" className="btn btn-primary">Upload invoice</Link> : undefined}
        />
      ) : (
        <div className="glass-card overflow-hidden rounded-md">
          <div className="overflow-x-auto">
            <table className="tbl w-full min-w-[760px]">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.02]">
                  <th>Invoice</th><th>Vendor / Customer</th><th>Date</th><th>Due date</th><th>Amount</th><th>Tax</th><th>Status</th><th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((inv, i) => (
                  <motion.tr
                    key={inv.id}
                    initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.03, 0.4) }}
                    className="border-b border-white/[0.04] transition-colors last:border-0 hover:bg-white/[0.03]"
                  >
                    <td>
                      <Link to={`/invoices/${inv.id}`} className="flex items-center gap-2.5 font-medium text-text hover:text-accent-bright">
                        <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-white/[0.05] text-muted"><FileText size={15} /></span>
                        <span className="max-w-[180px] truncate">{inv.invoiceNumber || inv.fileName}</span>
                      </Link>
                    </td>
                    <td className="text-muted">{inv.vendor || '—'}</td>
                    <td className="text-muted">{formatDate(inv.date)}</td>
                    <td className="text-muted">{formatDate(inv.dueDate)}</td>
                    <td className="font-semibold text-text">{formatMoney(inv.amount, inv.currency)}</td>
                    <td className="text-muted">{formatMoney(inv.tax, inv.currency)}</td>
                    <td><Badge tone={STATUS_TONE[inv.status]}>{inv.status}</Badge></td>
                    <td>
                      <Link to={`/invoices/${inv.id}`} className="btn btn-ghost !px-3 !py-1 text-xs">Open</Link>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
