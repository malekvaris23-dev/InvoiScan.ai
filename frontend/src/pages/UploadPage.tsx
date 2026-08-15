import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  UploadCloud, FileText, X, CheckCircle2, AlertCircle, Loader2, ScanLine, Sparkles,
  ShieldCheck, Eye, FileJson, FileSpreadsheet, FileDown, RefreshCw, Trash2, Copy, File as FileIcon, Play,
} from 'lucide-react'
import { clsx } from 'clsx'
import { useApp } from '@/lib/store'
import { api, ApiError } from '@/lib/api'
import type { Invoice } from '@/lib/types'
import { Badge, Progress, Spinner } from '@/components/ui'
import { formatMoney, formatDate } from '@/lib/format'

type Phase = 'idle' | 'dragover' | 'uploading' | 'scanning' | 'extracting' | 'validating' | 'success' | 'error'

const PHASES: Array<{ phase: Phase; label: string; icon: any }> = [
  { phase: 'uploading', label: 'Uploading…', icon: UploadCloud },
  { phase: 'scanning', label: 'Scanning document…', icon: ScanLine },
  { phase: 'extracting', label: 'Extracting fields with AI…', icon: Sparkles },
  { phase: 'validating', label: 'Validating totals & tax…', icon: ShieldCheck },
  { phase: 'success', label: 'Complete!', icon: CheckCircle2 },
]

const ACCEPT = '.pdf,.png,.jpg,.jpeg,.tiff,.tif'

export default function UploadPage() {
  const { toastMessage, user } = useApp()
  const navigate = useNavigate()
  const [phase, setPhase] = useState<Phase>('idle')
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<Invoice | null>(null)
  const [timeline, setTimeline] = useState<Array<{ label: string; done: boolean; active?: boolean }>>([])
  const [isDemo, setIsDemo] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const reset = () => {
    setPhase('idle'); setFileName(''); setFileSize(0); setError(null); setResult(null); setProgress(0); setTimeline([]); setIsDemo(false)
    if (inputRef.current) inputRef.current.value = ''
  }

  const runTimeline = useCallback((base: number) => {
    const steps = [
      { label: 'Uploaded', done: true, active: false },
      { label: 'Scanning', done: false, active: true },
      { label: 'Extracting', done: false, active: false },
      { label: 'Validating', done: false, active: false },
      { label: 'Complete', done: false, active: false },
    ]
    setTimeline(steps)
    const timers: ReturnType<typeof setTimeout>[] = []
    steps.forEach((_, idx) => {
      timers.push(setTimeout(() => {
        setTimeline((prev) => prev.map((s, i) => ({ ...s, done: i < idx + 1, active: i === idx + 1 })))
      }, base + idx * 500))
    })
    return timers
  }, [])

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = []
    if (phase === 'uploading') {
      let p = 0
      const int = setInterval(() => { p = Math.min(100, p + Math.random() * 14); setProgress(p) }, 140)
      timers.push(int as unknown as ReturnType<typeof setTimeout>)
    }
    if (phase === 'scanning') setProgress(100)
    return () => timers.forEach(clearTimeout)
  }, [phase])

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    const ext = file.name.split('.').pop()?.toLowerCase() || ''
    const okExt = ['pdf', 'png', 'jpg', 'jpeg', 'tiff', 'tif'].includes(ext)
    if (!okExt) { setError(`Unsupported file type ".${ext}". Supported: PDF, PNG, JPG, JPEG, TIFF.`); setPhase('error'); return }
    if (file.size > 10 * 1024 * 1024) { setError(`File is ${(file.size / 1024 / 1024).toFixed(1)} MB. Maximum is 10 MB.`); setPhase('error'); return }
    if (file.size === 0) { setError('The file appears to be empty or corrupted (0 bytes).'); setPhase('error'); return }

    setError(null)
    setResult(null)
    setFileName(file.name)
    setFileSize(file.size)
    setPhase('uploading')
    setProgress(5)
    const timers = runTimeline(600)

    try {
      // Scanning phase after a beat (simulates pipeline for UX; server also validates)
      setTimeout(() => setPhase('scanning'), 900)
      setTimeout(() => setPhase('extracting'), 1800)
      setTimeout(() => setPhase('validating'), 2700)

      const res = await api.upload<{ invoice: Invoice }>('/upload', file)
      setResult(res.invoice)
      setPhase('success')
      setProgress(100)
      toastMessage('Invoice processed successfully')
      const pending: any = { id: res.invoice.id, type: 'invoice', text: `Processed ${res.invoice.fileName}`, at: Date.now() }
      useApp.getState().pushActivity(pending)
    } catch (err) {
      clearTimeoutTimers(timers)
      const code = err instanceof ApiError ? err.code : null
      if (code === 'NO_CREDITS') {
        setPhase('error')
        setError('You are out of free credits for this month. Upgrade to continue processing invoices.')
        navigate('/settings/billing?upgrade=1', { replace: true })
      } else {
        setPhase('error')
        setError(err instanceof ApiError ? err.message : 'Upload failed. Please try again.')
      }
    }
  }

  const clearTimeoutTimers = (timers: ReturnType<typeof setTimeout>[]) => { timers.forEach(clearTimeout) }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setPhase((p) => (p === 'dragover' ? 'idle' : p))
    handleFile(e.dataTransfer.files?.[0])
  }

  const runDemo = () => {
    setIsDemo(true)
    reset()
    const sampleName = 'demo-invoice.pdf'
    setFileName(sampleName)
    setFileSize(84521)
    setPhase('uploading')
    setProgress(5)
    const timers = runTimeline(400)
    setTimeout(() => setPhase('scanning'), 800)
    setTimeout(() => setPhase('extracting'), 1600)
    setTimeout(() => setPhase('validating'), 2400)
    setTimeout(() => {
      const demo: Invoice = {
        id: 'demo-' + Date.now(),
        userId: 'demo',
        fileName: sampleName,
        status: 'Processed',
        vendor: 'Nova Design Co.',
        invoiceNumber: 'INV-2026-1743',
        date: '2026-07-28',
        dueDate: '2026-08-27',
        amount: 1247.5,
        tax: 82.5,
        discount: 0,
        currency: 'USD',
        terms: 'Net 30',
        lineItems: [
          { description: 'Brand identity & logo package', quantity: 1, unitPrice: 900, amount: 900 },
          { description: 'Marketing site pages (4)', quantity: 4, unitPrice: 65, amount: 260 },
          { description: 'Priority support — monthly', quantity: 1, unitPrice: 5, amount: 5 },
        ],
        confidence: 0.98,
        extractedAt: Date.now(),
        timeline: [],
        data: { demo: true },
      }
      setResult(demo)
      setPhase('success')
      setProgress(100)
      toastMessage('Demo invoice processed — no credits consumed')
    }, 3300)
  }

  const exportJson = () => {
    if (!result) return
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${result.invoiceNumber || result.fileName}.json`
    a.click()
    URL.revokeObjectURL(url)
    toastMessage('Exported JSON')
  }

  const exportCsv = () => {
    if (!result) return
    const rows = [
      ['Invoice', result.invoiceNumber || '', 'Vendor', result.vendor || '', 'Date', result.date || '', 'Total', String(result.amount || ''), 'Tax', String(result.tax || ''), 'Currency', result.currency || ''],
    ]
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${result.invoiceNumber || 'invoice'}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toastMessage('Exported CSV')
  }

  const notAllowed = phase !== 'idle' && phase !== 'error' && phase !== 'success' && phase !== 'dragover'

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-text">Upload & OCR</h1>
          <p className="mt-1 text-sm text-muted">PDF, PNG, JPG, JPEG or TIFF · up to 10 MB · AI extraction with confidence scores.</p>
        </div>
        {user?.plan === 'free' && (
          <Badge tone="warning">{typeof user.credits.remaining === 'number' ? `${user.credits.remaining} credits left` : 'Unlimited'}</Badge>
        )}
      </div>

      {!result && phase !== 'success' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className={clsx(
            'relative flex min-h-[320px] flex-col items-center justify-center overflow-hidden rounded-lg border-2 border-dashed p-8 text-center transition-all duration-300',
            phase === 'dragover' ? 'border-primary bg-primary/10 scale-[1.01]' : 'border-white/10 bg-white/[0.02]'
          )}
          onDragOver={(e) => { e.preventDefault(); setPhase('dragover') }}
          onDragLeave={() => setPhase((p) => (p === 'dragover' ? 'idle' : p))}
          onDrop={onDrop}
        >
          {phase === 'idle' || phase === 'dragover' ? (
            <>
              <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-brand-gradient/20 text-primary-bright animate-float">
                <UploadCloud size={30} />
              </div>
              <h2 className="text-lg font-bold text-text">{phase === 'dragover' ? 'Drop it here!' : 'Drag & drop your invoice'}</h2>
              <p className="mt-1.5 max-w-sm text-sm text-muted">or click to browse. Your file is validated for type, size and corruption on the server.</p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button onClick={() => inputRef.current?.click()} className="btn btn-primary">Choose file <FileText size={15} /></button>
                <button onClick={runDemo} className="btn btn-ghost"><Play size={15} /> Try live demo (free)</button>
              </div>
              <p className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-muted">
                {['PDF', 'PNG', 'JPG', 'JPEG', 'TIFF'].map((f) => <span key={f} className="chip !px-2 !py-0.5 !text-[10px]">{f}</span>)}
                <span>· max 10 MB</span>
              </p>
              <input ref={inputRef} type="file" accept={ACCEPT} className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} aria-label="Upload invoice file" />
            </>
          ) : phase === 'error' ? (
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-danger/15 text-danger"><AlertCircle size={26} /></div>
              <h2 className="text-lg font-bold text-text">Upload failed</h2>
              <p className="mx-auto mt-1.5 max-w-sm text-sm text-danger">{error}</p>
              <div className="mt-6 flex gap-3">
                <button onClick={() => inputRef.current?.click()} className="btn btn-primary">Try again</button>
                <button onClick={reset} className="btn btn-ghost">Reset</button>
              </div>
            </div>
          ) : (
            <div className="w-full max-w-md">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-white/[0.05] text-accent-bright">
                  {phase === 'uploading' || phase === 'scanning' ? <Loader2 size={20} className="animate-spin" /> : <FileText size={20} />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-text">{fileName}</p>
                  <p className="text-xs text-muted">{(fileSize / 1024).toFixed(1)} KB · processing</p>
                </div>
                <button onClick={reset} className="rounded-md p-1.5 text-muted hover:bg-white/10" aria-label="Cancel"><X size={16} /></button>
              </div>
              <Progress value={progress} className="mb-4" />
              <div className="space-y-2">
                {timeline.map((s, i) => (
                  <div key={s.label} className={clsx('flex items-center gap-2.5 text-sm transition-all', s.done ? 'text-text' : s.active ? 'text-accent-bright' : 'text-muted/50')}>
                    <span className={clsx('flex h-5 w-5 items-center justify-center rounded-full', s.done ? 'bg-success/20 text-success' : s.active ? 'bg-accent/20 animate-pulse' : 'bg-white/[0.04]')}>
                      {s.done ? <CheckCircle2 size={13} /> : s.active ? <Loader2 size={12} className="animate-spin" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                    </span>
                    {s.label}
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* Result */}
      <AnimatePresence>
        {result && phase === 'success' && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="flex flex-wrap items-center gap-3 rounded-md border border-success/25 bg-success/[0.06] px-5 py-4">
              <CheckCircle2 className="text-success" size={22} />
              <div className="flex-1">
                <p className="font-bold text-text">Extraction complete</p>
                <p className="text-xs text-muted">{isDemo ? 'Demo run — no credits consumed.' : `Confidence ${Math.round((result.confidence || 0) * 100)}%`}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={exportJson} className="btn btn-ghost !py-1.5 text-xs"><FileJson size={14} /> JSON</button>
                <button onClick={exportCsv} className="btn btn-ghost !py-1.5 text-xs"><FileSpreadsheet size={14} /> CSV</button>
                <button onClick={() => navigate(`/invoices/${result.id}`)} className="btn btn-primary !py-1.5 text-xs"><Eye size={14} /> Open invoice</button>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="glass-card rounded-md p-5">
                <h3 className="mb-4 font-bold text-text">Extracted fields</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  {[
                    ['Vendor', result.vendor || '—'],
                    ['Invoice #', result.invoiceNumber || '—'],
                    ['Date', formatDate(result.date)],
                    ['Due date', formatDate(result.dueDate)],
                    ['Subtotal', formatMoney((result.amount || 0) - (result.tax || 0) + (result.discount || 0), result.currency)],
                    ['Tax', formatMoney(result.tax, result.currency)],
                    ['Discount', formatMoney(result.discount, result.currency)],
                    ['Total', formatMoney(result.amount, result.currency)],
                    ['Currency', result.currency || 'USD'],
                    ['Terms', result.terms || '—'],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <p className="text-xs uppercase tracking-wide text-muted">{k}</p>
                      <p className="mt-0.5 font-semibold text-text">{v}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-5">
                  <div className="mb-1 flex justify-between text-xs"><span className="text-muted">Confidence</span><span className="font-semibold text-accent-bright">{Math.round((result.confidence || 0) * 100)}%</span></div>
                  <Progress value={(result.confidence || 0) * 100} />
                </div>
              </div>

              <div className="glass-card rounded-md p-5">
                <h3 className="mb-4 font-bold text-text">Line items</h3>
                {result.lineItems?.length ? (
                  <div className="space-y-2.5">
                    {result.lineItems.map((li, i) => (
                      <div key={i} className="flex items-center justify-between rounded-sm border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5 text-sm">
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-text">{li.description}</p>
                          <p className="text-xs text-muted">{li.quantity} × {formatMoney(li.unitPrice, result.currency)}</p>
                        </div>
                        <span className="font-semibold">{formatMoney(li.amount, result.currency)}</span>
                      </div>
                    ))}
                  </div>
                ) : <p className="py-6 text-center text-sm text-muted">No line items detected.</p>}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!result && phase !== 'success' && (
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { icon: ScanLine, title: 'OCR intelligence', text: 'Reads text from scans and PDFs with Google Gemini when configured.' },
            { icon: ShieldCheck, title: 'Server-side validation', text: 'Extension, MIME, size and corruption checks happen on the backend.' },
            { icon: Sparkles, title: 'Structured export', text: 'Vendor, line items, tax, totals — exportable as JSON or CSV.' },
          ].map((c, i) => (
            <div key={i} className="glass-card rounded-md p-5">
              <c.icon size={20} className="mb-3 text-accent-bright" />
              <h4 className="text-sm font-bold text-text">{c.title}</h4>
              <p className="mt-1 text-xs leading-relaxed text-muted">{c.text}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
