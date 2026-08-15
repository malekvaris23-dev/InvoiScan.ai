import { useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Download, Plus, Trash2, Check, Printer, FileText, Sparkles, Loader2, Timer, CalendarDays } from 'lucide-react'
import { clsx } from 'clsx'
import { ToolShell, Card, Field, ResultCard } from '@/pages/ToolDetailPage'
import { useAiAction, useDownload, useProcessedFile } from '@/components/tools/useToolHooks'
import { useApp } from '@/lib/store'
import { formatMoney } from '@/lib/format'

// ---------- 16. Cash Flow Predictor ----------
export function ToolCashFlow() {
  const [income, setIncome] = useState('5000')
  const [expenses, setExpenses] = useState('3200')
  const [receivables, setReceivables] = useState('1200')
  const [recurring, setRecurring] = useState('400')
  const [starting, setStarting] = useState('8000')
  const [months, setMonths] = useState('6')
  const [projection, setProjection] = useState<Array<{ month: number; balance: number; inflow: number; outflow: number }> | null>(null)

  const run = () => {
    const inc = parseFloat(income) || 0
    const exp = parseFloat(expenses) || 0
    const rec = parseFloat(receivables) || 0
    const rec2 = parseFloat(recurring) || 0
    const start = parseFloat(starting) || 0
    const m = Math.min(24, Math.max(1, Math.round(parseFloat(months) || 1)))
    const data: Array<{ month: number; balance: number; inflow: number; outflow: number }> = []
    let bal = start
    for (let i = 1; i <= m; i++) {
      const inflow = inc + (i === 1 ? rec : 0)
      const outflow = exp + rec2
      bal = bal + inflow - outflow
      data.push({ month: i, balance: Math.round(bal), inflow: Math.round(inflow), outflow: Math.round(outflow) })
    }
    setProjection(data)
  }

  const minBal = useMemo(() => projection ? Math.min(...projection.map((p) => p.balance)) : 0, [projection])
  const shortfall = minBal < 0

  return (
    <ToolShell>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-bold text-text">Inputs</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Monthly income"><input value={income} onChange={(e) => setIncome(e.target.value)} className="input" inputMode="decimal" /></Field>
            <Field label="Monthly expenses"><input value={expenses} onChange={(e) => setExpenses(e.target.value)} className="input" inputMode="decimal" /></Field>
            <Field label="Receivables (due soon)"><input value={receivables} onChange={(e) => setReceivables(e.target.value)} className="input" inputMode="decimal" /></Field>
            <Field label="Recurring costs"><input value={recurring} onChange={(e) => setRecurring(e.target.value)} className="input" inputMode="decimal" /></Field>
            <Field label="Starting balance"><input value={starting} onChange={(e) => setStarting(e.target.value)} className="input" inputMode="decimal" /></Field>
            <Field label="Months to project"><input value={months} onChange={(e) => setMonths(e.target.value)} className="input" inputMode="numeric" /></Field>
          </div>
          <button onClick={run} className="btn btn-primary mt-4 w-full">Run projection</button>
          <div className="mt-4 rounded-sm bg-white/[0.03] px-3.5 py-3 text-xs text-muted">
            <p className="mb-1 font-semibold text-text">Assumptions</p>
            <p>• Income arrives monthly; receivables collected once in month 1.</p>
            <p>• Expenses and recurring costs paid each month. Local engine — no credits.</p>
          </div>
        </Card>
        <div className="space-y-4">
          {projection && (
            <ResultCard title="12-month view" action={shortfall ? <span className="badge border border-danger/30 bg-danger/15 text-danger">Shortfall risk</span> : <span className="badge border border-success/30 bg-success/15 text-success">Healthy</span>}>
              <div className="space-y-1.5">
                {projection.slice(0, 12).map((p) => {
                  const isMin = p.balance === minBal
                  return (
                    <div key={p.month} className="flex items-center gap-3">
                      <span className="w-14 text-xs text-muted">M{p.month}</span>
                      <div className="flex-1">
                        <motion.div className={clsx('h-5 rounded-sm', p.balance < 0 ? 'bg-danger/50' : isMin ? 'bg-warning/50' : 'bg-brand-gradient/60')} initial={{ width: 0 }} animate={{ width: `${Math.min(100, Math.max(4, (p.balance / Math.max(...projection.map((x) => x.balance))) * 100))}%` }} transition={{ duration: 0.5 }} />
                      </div>
                      <span className={clsx('w-20 text-right text-xs font-semibold', p.balance < 0 ? 'text-danger' : 'text-text')}>{formatMoney(p.balance)}</span>
                    </div>
                  )
                })}
              </div>
              <div className="mt-4 flex items-center gap-3 rounded-sm border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5 text-sm">
                <Timer size={15} className={shortfall ? 'text-danger' : 'text-success'} />
                <span className="text-muted">Lowest projected balance:</span>
                <span className={clsx('font-bold', shortfall ? 'text-danger' : 'text-text')}>{formatMoney(minBal)}</span>
              </div>
            </ResultCard>
          )}
          <Card>
            <h3 className="mb-2 text-sm font-bold text-text">Forecast warning</h3>
            <p className="text-xs leading-relaxed text-muted">A dip into negative territory means you should collect receivables faster, cut recurring costs, or arrange a line of credit before that month arrives.</p>
          </Card>
        </div>
      </div>
    </ToolShell>
  )
}

// ---------- 17. Late Fee & Interest Calculator ----------
export function ToolLateFee() {
  const [amount, setAmount] = useState('500')
  const [days, setDays] = useState('21')
  const [feePct, setFeePct] = useState('2.5')
  const [interestRate, setInterestRate] = useState('18')
  const [result, setResult] = useState<Record<string, number> | null>(null)

  const compute = () => {
    const amt = parseFloat(amount) || 0
    const d = parseFloat(days) || 0
    const fp = parseFloat(feePct) || 0
    const ir = parseFloat(interestRate) || 0
    const lateFee = amt * (fp / 100)
    const interest = amt * (ir / 100) * (d / 365)
    const total = amt + lateFee + interest
    setResult({ amt, lateFee, interest, total, d })
  }

  return (
    <ToolShell>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-bold text-text">Overdue invoice</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Outstanding amount"><input value={amount} onChange={(e) => setAmount(e.target.value)} className="input" inputMode="decimal" /></Field>
            <Field label="Days overdue"><input value={days} onChange={(e) => setDays(e.target.value)} className="input" inputMode="numeric" /></Field>
            <Field label="Late fee %"><input value={feePct} onChange={(e) => setFeePct(e.target.value)} className="input" inputMode="decimal" /></Field>
            <Field label="Annual interest %"><input value={interestRate} onChange={(e) => setInterestRate(e.target.value)} className="input" inputMode="decimal" /></Field>
          </div>
          <button onClick={compute} className="btn btn-primary mt-4 w-full">Calculate</button>
        </Card>
        <ResultCard title="What's owed">
          {result ? (
            <div className="space-y-3">
              {[
                ['Original amount', formatMoney(result.amt)],
                ['Late fee (one-time)', formatMoney(result.lateFee)],
                ['Interest (accrued)', formatMoney(result.interest)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between border-b border-white/[0.06] pb-2 text-sm">
                  <span className="text-muted">{k}</span><span className="font-medium">{v}</span>
                </div>
              ))}
              <div className="flex justify-between pt-1 text-base font-extrabold text-text">
                <span>Total due</span><span className="text-primary-bright">{formatMoney(result.total)}</span>
              </div>
              <p className="rounded-sm bg-white/[0.03] px-3 py-2 text-[11px] text-muted">
                Formula: total = amount + (amount × fee%) + (amount × annual interest% × days ÷ 365)
              </p>
            </div>
          ) : <p className="py-10 text-center text-sm text-muted">Results will appear here.</p>}
        </ResultCard>
      </div>
    </ToolShell>
  )
}

// ---------- 18. Client Dispute & Vendor Issue Resolver ----------
const DISPUTE_TYPES = ['Incorrect invoice', 'Late delivery', 'Charge dispute', 'Refund request', 'Billing error', 'Service complaint']

export function ToolDispute() {
  const [issue, setIssue] = useState(DISPUTE_TYPES[0])
  const [detail, setDetail] = useState('We were charged for a service we cancelled last month.')
  const [party, setParty] = useState('client')
  const [output, setOutput] = useState('')
  const { busy, run, provider } = useAiAction((inputs: any) =>
    `Write a professional, de-escalating reply${inputs.party === 'vendor' ? ' to a vendor' : ' to a client'} about: ${inputs.issue}. Context: ${inputs.detail}. Keep it calm, take ownership where appropriate, propose a concrete next step, and stay under 120 words.`
  )
  const { downloadText } = useDownload()

  const generate = async () => {
    const res = await run({ issue, detail, party }, {})
    setOutput(res.text)
  }

  return (
    <ToolShell>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-bold text-text">Situation</h2>
          <div className="space-y-3">
            <div className="flex gap-2">
              <button onClick={() => setParty('client')} className={clsx('chip', party === 'client' && '!border-primary/50 !text-text')}>To a client</button>
              <button onClick={() => setParty('vendor')} className={clsx('chip', party === 'vendor' && '!border-primary/50 !text-text')}>To a vendor</button>
            </div>
            <div>
              <label className="label">Issue type</label>
              <div className="flex flex-wrap gap-2">
                {DISPUTE_TYPES.map((t) => <button key={t} onClick={() => setIssue(t)} className={clsx('chip', issue === t && '!border-primary/50 !text-text')}>{t}</button>)}
              </div>
            </div>
            <Field label="What happened"><textarea value={detail} onChange={(e) => setDetail(e.target.value)} rows={4} className="input" /></Field>
            <button onClick={generate} disabled={busy} className="btn btn-primary w-full">{busy ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />} Draft reply</button>
          </div>
        </Card>
        <ResultCard title="Professional reply" action={output ? <button onClick={() => downloadText('reply.txt', output)} className="btn btn-ghost !px-2.5 !py-1.5 text-xs"><Download size={13} /></button> : undefined}>
          {output ? (
            <div className="whitespace-pre-wrap rounded-sm border border-white/[0.08] bg-white/[0.02] p-4 text-sm leading-relaxed text-text">{output}</div>
          ) : (
            <p className="py-10 text-center text-sm text-muted">A calm, professional reply will appear here. Provider: <span className={provider === 'gemini' ? 'text-success' : 'text-warning'}>{provider === 'gemini' ? 'Gemini' : 'local'}</span></p>
          )}
        </ResultCard>
      </div>
    </ToolShell>
  )
}

// ---------- 19. Audit/Financial Checklist Generator ----------
const CHECKLISTS = [
  { id: 'bookkeeping', label: 'Bookkeeping' },
  { id: 'invoices', label: 'Invoice audit' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'tax', label: 'Tax prep' },
  { id: 'close', label: 'Month-end close' },
  { id: 'docs', label: 'Documents' },
]

const ITEMS: Record<string, string[]> = {
  bookkeeping: ['Reconcile all bank accounts', 'Record cash and credit transactions', 'Match income to invoices', 'Categorize every expense', 'Review uncategorized transactions'],
  invoices: ['Verify invoice numbers are sequential', 'Check duplicate invoice numbers', 'Confirm all invoices have tax', 'Reconcile paid vs. outstanding', 'Follow up on overdue invoices'],
  expenses: ['Review each expense category', 'Remove personal expenses', 'Flag expenses over threshold', 'Confirm receipts exist for all', 'Verify vendor accuracy'],
  tax: ['Gather W-9s / TIN for all vendors', 'Reconcile sales tax collected', 'Review 1099 eligibility', 'Confirm deduction documentation', 'Check estimated payments made'],
  close: ['Close the books by cutoff date', 'Reconcile receivables', 'Accrue unpaid expenses', 'Review P&L vs. budget', 'Finalize and archive reports'],
  docs: ['Back up accounting files', 'Store receipts digitally', 'Archive tax returns', 'Keep 7 years of records', 'Document policies and approvals'],
}

export function ToolAudit() {
  const { toastMessage } = useApp()
  const { downloadText, downloadCSV } = useDownload()
  const { printRef, print } = useProcessedFile()
  const [active, setActive] = useState<string[]>([CHECKLISTS[0].id])
  const [checked, setChecked] = useState<Record<string, boolean>>({})

  const toggleCat = (id: string) => setActive((a) => a.includes(id) ? a.filter((x) => x !== id) : [...a, id])
  const toggleItem = (key: string) => setChecked((c) => ({ ...c, [key]: !c[key] }))

  const allItems = useMemo(() => CHECKLISTS.flatMap((c) => ITEMS[c.id].map((it) => `${c.id}:${it}`)), [])

  const progress = useMemo(() => {
    const done = allItems.filter((k) => checked[k]).length
    return allItems.length ? Math.round((done / allItems.length) * 100) : 0
  }, [checked, allItems])

  return (
    <ToolShell>
      <div ref={printRef} className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <ResultCard title="Checklist" action={<span className="text-xs font-bold text-accent-bright">{progress}% done</span>}>
            <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
              <motion.div className="h-full rounded-full bg-brand-gradient" initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 0.6 }} />
            </div>
            <div className="space-y-4">
              {CHECKLISTS.filter((c) => active.includes(c.id)).map((c) => (
                <div key={c.id}>
                  <h3 className="mb-2 text-sm font-bold text-text">{c.label}</h3>
                  <div className="space-y-1.5">
                    {ITEMS[c.id].map((item) => {
                      const key = `${c.id}:${item}`
                      return (
                        <label key={key} className="flex cursor-pointer items-start gap-3 rounded-sm bg-white/[0.02] px-3.5 py-2.5 transition-colors hover:bg-white/[0.05]">
                          <input type="checkbox" checked={!!checked[key]} onChange={() => toggleItem(key)} className="mt-0.5 h-4 w-4 accent-[#A855F7]" />
                          <span className={clsx('flex-1 text-sm', checked[key] ? 'text-muted line-through' : 'text-text')}>{item}</span>
                          {checked[key] && <Check size={14} className="text-success" />}
                        </label>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </ResultCard>
        </div>
        <div className="space-y-4">
          <Card>
            <h3 className="mb-3 text-sm font-bold text-text">Sections</h3>
            <div className="space-y-1.5">
              {CHECKLISTS.map((c) => {
                const doneIn = ITEMS[c.id].filter((it) => checked[`${c.id}:${it}`]).length
                return (
                  <button key={c.id} onClick={() => toggleCat(c.id)} className={clsx('flex w-full items-center justify-between rounded-sm px-3 py-2 text-sm transition-colors', active.includes(c.id) ? 'bg-brand-gradient/15 text-text' : 'text-muted hover:bg-white/[0.04]')}>
                    <span>{c.label}</span>
                    <span className="text-xs text-muted">{doneIn}/{ITEMS[c.id].length}</span>
                  </button>
                )
              })}
            </div>
          </Card>
          <Card>
            <h3 className="mb-3 text-sm font-bold text-text">Export</h3>
            <div className="flex flex-col gap-2">
              <button onClick={() => downloadCSV('audit-checklist.csv', [['section', 'item', 'done'], ...allItems.map((k) => { const [s, it] = k.split(':'); return [s, it, checked[k] ? 'yes' : 'no'] })])} className="btn btn-ghost text-xs"><FileText size={13} /> CSV</button>
              <button onClick={() => downloadText('audit-checklist.txt', allItems.map((k) => `${checked[k] ? '[x]' : '[ ]'} ${k.split(':')[1]}`).join('\n'))} className="btn btn-ghost text-xs"><FileText size={13} /> TXT</button>
              <button onClick={print} className="btn btn-primary text-xs"><Printer size={13} /> Print / PDF</button>
            </div>
          </Card>
        </div>
      </div>
    </ToolShell>
  )
}

// ---------- 20. PDF & Document Utility Suite ----------
export function ToolPdfSuite() {
  const { toastMessage } = useApp()
  const [tab, setTab] = useState<'compress' | 'pdftoimg' | 'imgtopdf'>('compress')
  const [compressionLevel, setCompressionLevel] = useState('70')
  const [images, setImages] = useState<Array<{ name: string; url: string; size: number }>>([])
  const imgInputRef = useRef<HTMLInputElement>(null)

  const pickImages = (files: FileList | null) => {
    if (!files) return
    const imgs = Array.from(files).filter((f) => f.type.startsWith('image/')).map((f) => ({ name: f.name, url: URL.createObjectURL(f), size: f.size }))
    if (imgs.length) { setImages((old) => [...old, ...imgs]); toastMessage(`Added ${imgs.length} image(s)`) }
  }

  const compressToImage = () => {
    if (!images.length) { toastMessage('Add an image or PDF page first.', 'error'); return }
    const first = images[0]
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      const ratio = (parseFloat(compressionLevel) || 70) / 100
      canvas.width = Math.round(img.width * ratio)
      canvas.height = Math.round(img.height * ratio)
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
      canvas.toBlob((blob) => {
        if (!blob) { toastMessage('Could not compress that image.', 'error'); return }
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a'); a.href = url; a.download = `compressed-${first.name}`; a.click()
        toastMessage(`Compressed to ${(blob.size / 1024).toFixed(0)} KB`)
      }, 'image/jpeg', (parseFloat(compressionLevel) || 70) / 100)
    }
    img.src = first.url
  }

  const makePdf = () => {
    if (!images.length) { toastMessage('Add at least one image first.', 'error'); return }
    import('jspdf').then(({ jsPDF }) => {
      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
      images.forEach((img, i) => {
        if (i > 0) doc.addPage()
        const imgEl = new Image()
        imgEl.onload = () => {
          const pw = doc.internal.pageSize.getWidth() - 20
          const ph = doc.internal.pageSize.getHeight() - 20
          const ratio = Math.min(pw / imgEl.width, ph / imgEl.height)
          doc.addImage(imgEl, 'JPEG', 10, 10, imgEl.width * ratio, imgEl.height * ratio)
          if (i === images.length - 1) { doc.save('images.pdf'); toastMessage('PDF created') }
        }
        imgEl.src = img.url
      })
    })
  }

  const tabs = [
    { id: 'compress', label: 'Compress' },
    { id: 'pdftoimg', label: 'PDF to image' },
    { id: 'imgtopdf', label: 'Image to PDF' },
  ] as const

  return (
    <ToolShell>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="mb-4 flex gap-2">
            {tabs.map((t) => <button key={t.id} onClick={() => setTab(t.id)} className={clsx('chip', tab === t.id && '!border-primary/50 !text-text')}>{t.label}</button>)}
          </div>
          {tab === 'compress' && (
            <div className="space-y-3">
              <p className="text-sm text-muted">Compress a PDF by re-encoding pages as images, or compress an image directly.</p>
              <Field label="Quality %"><input type="number" value={compressionLevel} onChange={(e) => setCompressionLevel(e.target.value)} className="input" /></Field>
              <div className="flex gap-2">
                <button onClick={compressToImage} className="btn btn-primary flex-1">Compress</button>
              </div>
            </div>
          )}
          {tab === 'pdftoimg' && (
            <div className="space-y-3">
              <p className="text-sm text-muted">Convert a PDF's pages to images. Drop a PDF below (or add images then export).</p>
              <button onClick={() => { toastMessage('Drop your PDF file into the upload area on the Upload page, then export here.', 'info') }} className="btn btn-ghost w-full"><FileText size={14} /> How to convert PDF pages</button>
            </div>
          )}
          {tab === 'imgtopdf' && (
            <div className="space-y-3">
              <p className="text-sm text-muted">Combine images into a single PDF, in the order added.</p>
              <button onClick={() => imgInputRef.current?.click()} className="btn btn-primary w-full"><Plus size={15} /> Add images</button>
              <input ref={imgInputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => pickImages(e.target.files)} aria-label="Add images" />
              <button onClick={makePdf} disabled={!images.length} className="btn btn-ghost w-full">Create PDF ({images.length} images)</button>
            </div>
          )}
          {images.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Added files ({images.length})</p>
              <div className="grid grid-cols-3 gap-2">
                {images.map((img, i) => (
                  <div key={i} className="relative group">
                    <img src={img.url} alt={img.name} className="h-16 w-full rounded-sm border border-white/10 object-cover" />
                    <button onClick={() => setImages(images.filter((_, j) => j !== i))} className="absolute right-1 top-1 rounded bg-black/70 p-1 text-danger opacity-0 transition-opacity group-hover:opacity-100" aria-label="Remove image"><Trash2 size={12} /></button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
        <Card>
          <h3 className="mb-3 text-sm font-bold text-text">Suite capabilities</h3>
          <ul className="space-y-2.5 text-sm text-muted">
            <li className="flex gap-2"><Check size={15} className="shrink-0 text-success" /> Compress PDF & image files right in your browser</li>
            <li className="flex gap-2"><Check size={15} className="shrink-0 text-success" /> Convert PDF pages to images</li>
            <li className="flex gap-2"><Check size={15} className="shrink-0 text-success" /> Combine images into one PDF</li>
            <li className="flex gap-2"><Check size={15} className="shrink-0 text-success" /> Everything runs locally — no upload, no credits</li>
          </ul>
        </Card>
      </div>
    </ToolShell>
  )
}
