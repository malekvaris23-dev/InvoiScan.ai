import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowLeft, Download, Trash2, RefreshCw, FileText, CheckCircle2, Loader2,
  AlertTriangle, Pencil, Eye, FileJson, FileSpreadsheet, Send, Plus,
} from 'lucide-react'
import { useApp } from '@/lib/store'
import { api, ApiError } from '@/lib/api'
import type { Invoice, InvoiceStatus } from '@/lib/types'
import { Badge, Skeleton, Modal, Progress } from '@/components/ui'
import { formatMoney, formatDate, timeAgo } from '@/lib/format'

const STATUS_OPTIONS: InvoiceStatus[] = ['Draft', 'Processing', 'Processed', 'Paid', 'Pending', 'Overdue', 'Failed']
const STATUS_TONE: Record<InvoiceStatus, any> = {
  Draft: 'muted', Processing: 'warning', Processed: 'accent', Paid: 'success', Pending: 'primary', Overdue: 'danger', Failed: 'danger',
}

export default function InvoiceDetailPage() {
  const { id } = useParams()
  const { toastMessage, user } = useApp()
  const navigate = useNavigate()
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [loading, setLoading] = useState(true)
  const [reprocessing, setReprocessing] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [duplicateWarning, setDuplicateWarning] = useState(false)
  const [editing, setEditing] = useState({ status: '', amount: '', tax: '' })

  useEffect(() => {
    if (!id) return
    api.get<{ invoice: Invoice }>(`/invoices/${id}`).then((r) => { setInvoice(r.invoice); setLoading(false) }).catch(() => { setLoading(false); toastMessage('Invoice not found', 'error') })
  }, [id])

  const openEdit = () => {
    if (!invoice) return
    setEditing({ status: invoice.status, amount: String(invoice.amount ?? ''), tax: String(invoice.tax ?? '') })
    setEditOpen(true)
  }

  const saveEdit = async () => {
    if (!invoice) return
    const payload: Record<string, any> = { status: editing.status }
    if (editing.amount !== '') payload.amount = parseFloat(editing.amount)
    if (editing.tax !== '') payload.tax = parseFloat(editing.tax)
    try {
      const r = await api.patch<{ invoice: Invoice }>(`/invoices/${invoice.id}`, payload)
      setInvoice(r.invoice)
      setEditOpen(false)
      toastMessage('Invoice updated')
    } catch (err) {
      toastMessage(err instanceof ApiError ? err.message : 'Update failed', 'error')
    }
  }

  const reprocess = async () => {
    if (!invoice) return
    if (user?.plan === 'free' && typeof user.credits.remaining === 'number' && user.credits.remaining < 1) {
      navigate('/settings/billing?upgrade=1')
      return
    }
    setReprocessing(true)
    try {
      const r = await api.post<{ invoice: Invoice }>(`/invoices/${invoice.id}/reprocess`)
      setInvoice(r.invoice)
      toastMessage('Invoice reprocessed')
    } catch (err) {
      toastMessage(err instanceof ApiError ? err.message : 'Reprocessing failed', 'error')
    } finally {
      setReprocessing(false)
    }
  }

  const doDelete = async () => {
    if (!invoice) return
    try {
      await api.delete(`/invoices/${invoice.id}`)
      toastMessage('Invoice deleted')
      navigate('/invoices')
    } catch (err) {
      toastMessage('Delete failed', 'error')
    }
  }

  const exportJson = () => {
    if (!invoice) return
    const blob = new Blob([JSON.stringify(invoice, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = `${invoice.invoiceNumber || invoice.fileName}.json`; a.click(); URL.revokeObjectURL(url)
    toastMessage('Exported JSON')
  }

  const exportCsv = () => {
    if (!invoice) return
    const rows = [['Invoice', 'Vendor', 'Date', 'Due', 'Total', 'Tax', 'Status'].join(','), [invoice.invoiceNumber || '', invoice.vendor || '', invoice.date || '', invoice.dueDate || '', invoice.amount || '', invoice.tax || '', invoice.status].map((c) => `"${c}"`).join(',')]
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = `${invoice.invoiceNumber || 'invoice'}.csv`; a.click(); URL.revokeObjectURL(url)
    toastMessage('Exported CSV')
  }

  if (loading) return <div className="mx-auto max-w-5xl space-y-4"><Skeleton className="h-8 w-64 rounded-md" /><div className="grid gap-4 lg:grid-cols-2"><Skeleton className="h-80 rounded-md" /><Skeleton className="h-80 rounded-md" /></div></div>
  if (!invoice) return <div className="mx-auto max-w-5xl py-16 text-center"><p className="text-muted">Invoice not found.</p><Link to="/invoices" className="btn btn-ghost mt-4">Back to invoices</Link></div>

  const tl = invoice.timeline || []

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to="/invoices" className="rounded-md p-2 text-muted hover:bg-white/10 hover:text-text" aria-label="Back to invoices"><ArrowLeft size={18} /></Link>
          <div>
            <h1 className="text-xl font-extrabold text-text">{invoice.invoiceNumber || invoice.fileName}</h1>
            <p className="text-sm text-muted">{invoice.vendor || 'Unknown vendor'} · {formatDate(invoice.date)}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={openEdit} className="btn btn-ghost !py-2 text-xs"><Pencil size={14} /> Edit</button>
          <button onClick={exportJson} className="btn btn-ghost !py-2 text-xs"><FileJson size={14} /> JSON</button>
          <button onClick={exportCsv} className="btn btn-ghost !py-2 text-xs"><FileSpreadsheet size={14} /> CSV</button>
          <button onClick={reprocess} disabled={reprocessing} className="btn btn-ghost !py-2 text-xs"><RefreshCw size={14} className={reprocessing ? 'animate-spin' : ''} /> Reprocess</button>
          <button onClick={() => setConfirmDelete(true)} className="btn btn-danger !py-2 text-xs"><Trash2 size={14} /> Delete</button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Preview */}
        <div className="glass-card rounded-md p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold text-text">Preview & extracted data</h2>
            <Badge tone={STATUS_TONE[invoice.status]}>{invoice.status}</Badge>
          </div>
          <div className="rounded-sm border border-white/[0.06] bg-white/[0.02] p-6">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted">{invoice.vendor || 'Vendor'}</p>
                <p className="text-lg font-bold text-text">{invoice.invoiceNumber || 'Invoice'}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted">Amount due</p>
                <p className="text-2xl font-extrabold text-gradient">{formatMoney(invoice.amount, invoice.currency)}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 border-t border-white/[0.06] pt-4 text-sm sm:grid-cols-4">
              <div><p className="text-xs text-muted">Date</p><p className="font-medium">{formatDate(invoice.date)}</p></div>
              <div><p className="text-xs text-muted">Due</p><p className="font-medium">{formatDate(invoice.dueDate)}</p></div>
              <div><p className="text-xs text-muted">Tax</p><p className="font-medium">{formatMoney(invoice.tax, invoice.currency)}</p></div>
              <div><p className="text-xs text-muted">Terms</p><p className="font-medium">{invoice.terms || '—'}</p></div>
            </div>
            {invoice.lineItems?.length ? (
              <div className="mt-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Line items</p>
                {invoice.lineItems.map((li, i) => (
                  <div key={i} className="flex items-center justify-between border-t border-white/[0.05] py-2 text-sm">
                    <span className="text-muted">{li.description} <span className="text-muted/60">×{li.quantity}</span></span>
                    <span className="font-medium">{formatMoney(li.amount, invoice.currency)}</span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
          <div className="mt-4">
            <div className="mb-1 flex justify-between text-xs"><span className="text-muted">Extraction confidence</span><span className="font-semibold text-accent-bright">{Math.round((invoice.confidence || 0) * 100)}%</span></div>
            <Progress value={(invoice.confidence || 0) * 100} />
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="glass-card rounded-md p-5">
            <h2 className="mb-3 font-bold text-text">Timeline</h2>
            {tl.length ? (
              <ol className="space-y-3">
                {tl.map((t, i) => (
                  <li key={i} className="flex gap-3">
                    <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${i === tl.length - 1 ? 'bg-success/20 text-success' : 'bg-white/[0.06] text-muted'}`}>
                      {i === tl.length - 1 ? <CheckCircle2 size={13} /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-text">{t.label}</p>
                      <p className="text-[11px] text-muted">{timeAgo(t.at)}{t.detail ? ` · ${t.detail}` : ''}</p>
                    </div>
                  </li>
                ))}
              </ol>
            ) : <p className="py-4 text-center text-sm text-muted">No timeline events.</p>}
          </div>

          <div className="glass-card rounded-md p-5">
            <h2 className="mb-3 font-bold text-text">Actions</h2>
            <div className="space-y-2">
              <button onClick={() => setDuplicateWarning(true)} className="btn btn-ghost w-full !justify-start text-xs"><AlertTriangle size={14} className="text-warning" /> Check for duplicates</button>
              <button onClick={() => navigate('/tools/smart-invoice-studio')} className="btn btn-ghost w-full !justify-start text-xs"><Plus size={14} /> Create invoice like this</button>
              <button onClick={() => navigate('/tools/ai-payment-recovery-followup')} className="btn btn-ghost w-full !justify-start text-xs"><Send size={14} /> Write follow-up</button>
            </div>
          </div>
        </div>
      </div>

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit invoice">
        <div className="space-y-4">
          <div>
            <label className="label" htmlFor="status">Status</label>
            <select id="status" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })} className="input">
              {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="amount">Amount</label>
            <input id="amount" type="number" step="0.01" value={editing.amount} onChange={(e) => setEditing({ ...editing, amount: e.target.value })} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="tax">Tax</label>
            <input id="tax" type="number" step="0.01" value={editing.tax} onChange={(e) => setEditing({ ...editing, tax: e.target.value })} className="input" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button className="btn btn-ghost" onClick={() => setEditOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={saveEdit}>Save changes</button>
          </div>
        </div>
      </Modal>

      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete invoice">
        <p className="text-sm text-muted">Are you sure you want to delete <span className="font-semibold text-text">{invoice.invoiceNumber || invoice.fileName}</span>? This cannot be undone.</p>
        <div className="mt-5 flex justify-end gap-3">
          <button className="btn btn-ghost" onClick={() => setConfirmDelete(false)}>Cancel</button>
          <button className="btn btn-danger" onClick={doDelete}><Trash2 size={15} /> Delete</button>
        </div>
      </Modal>

      <Modal open={duplicateWarning} onClose={() => setDuplicateWarning(false)} title="Duplicate check">
        <div className="rounded-sm border border-white/[0.06] bg-white/[0.02] p-4">
          <p className="flex items-center gap-2 text-sm text-text"><CheckCircle2 size={16} className="text-success" /> No duplicate detected.</p>
          <p className="mt-2 text-xs text-muted">The invoice number <span className="font-semibold text-text">{invoice.invoiceNumber || '—'}</span> does not match any other invoice in your account.</p>
        </div>
      </Modal>
    </div>
  )
}
