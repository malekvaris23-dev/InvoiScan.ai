import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  UploadCloud, Sparkles, Send, Loader2, Copy, Check, Download, MessageSquare, RefreshCw,
  Scale, AlertTriangle, FileText,
} from 'lucide-react'
import { clsx } from 'clsx'
import { ToolShell, Card, Field, ResultCard } from '@/pages/ToolDetailPage'
import { useAiAction, useDownload } from '@/components/tools/useToolHooks'
import { useApp } from '@/lib/store'
import { formatMoney } from '@/lib/format'

// ---------- 1. AI Invoice & Receipt Extractor ----------
export function ToolExtractor() {
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <ToolShell
      hero={
        <Card className="border-dashed">
          <div className="flex flex-col items-center py-6 text-center">
            <UploadCloud size={36} className="mb-3 text-primary-bright animate-float" />
            <h2 className="text-lg font-bold text-text">Extract an invoice</h2>
            <p className="mt-1 max-w-md text-sm text-muted">This tool is powered by the same OCR engine as the Upload page. Upload a PDF, PNG, JPG, JPEG or TIFF (max 10 MB).</p>
            <Link to="/upload" className="btn btn-primary mt-5">Go to Upload & OCR <UploadCloud size={15} /></Link>
            <button onClick={() => inputRef.current?.click()} className="btn btn-ghost mt-3 text-xs">or choose a file here</button>
            <input ref={inputRef} type="file" accept=".pdf,.png,.jpg,.jpeg,.tiff,.tif" className="hidden" onChange={(e) => { if (e.target.files?.[0]) window.location.href = '/upload' }} aria-label="Choose invoice file" />
          </div>
        </Card>
      }
    >
      <div className="grid gap-4 md:grid-cols-3">
        {[
          { title: 'Structured fields', text: 'Vendor, invoice number, dates, line items, subtotal, tax, discount, total, currency and terms.' },
          { title: 'Confidence scores', text: 'Every field is scored so you always know how reliable the extraction is.' },
          { title: 'Export ready', text: 'Download your extraction as JSON or CSV straight from the results.' },
        ].map((c) => (
          <Card key={c.title}><h3 className="text-sm font-bold text-text">{c.title}</h3><p className="mt-1 text-xs leading-relaxed text-muted">{c.text}</p></Card>
        ))}
      </div>
    </ToolShell>
  )
}

// ---------- 2. Small Business AI Copilot ----------
const COPILOT_SUGGESTIONS = ['How can I improve my cash flow?', 'What should I review before tax season?', 'How do I price my services better?', 'How do I follow up with late payers?']

export function ToolCopilot() {
  const { output, busy, provider, error, run } = useAiAction(() => '')
  const { user, toastMessage } = useApp()
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'ai'; text: string }>>([])

  const ask = async () => {
    const q = input.trim()
    if (!q || busy) return
    setInput('')
    setMessages((m) => [...m, { role: 'user', text: q }])
    try {
      const res = await run(q, {})
      setMessages((m) => [...m, { role: 'ai', text: res.text }])
    } catch { /* error surfaced in card */ }
  }

  return (
    <ToolShell>
      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold text-text">Ask anything</h2>
            {busy && <span className="flex items-center gap-1.5 text-xs text-muted"><Loader2 size={13} className="animate-spin" /> thinking…</span>}
          </div>
          <div className="space-y-3">
            {messages.map((m, i) => (
              <div key={i} className={clsx('bubble-in flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
                <div className={clsx('max-w-[85%] whitespace-pre-wrap rounded-sm px-4 py-2.5 text-sm leading-relaxed', m.role === 'user' ? 'bg-brand-gradient text-white' : 'border border-white/10 bg-white/[0.04] text-text')}>{m.text}</div>
              </div>
            ))}
            {output && !busy && messages[messages.length - 1]?.role !== 'ai' && (
              <div className="bubble-in max-w-[85%] whitespace-pre-wrap rounded-sm border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm text-text">{output}</div>
            )}
            {error && <p className="rounded-sm border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
            {messages.length === 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {COPILOT_SUGGESTIONS.map((s) => <button key={s} onClick={() => { setInput(s); setTimeout(() => setInput(s), 10) }} className="chip">{s}</button>)}
              </div>
            )}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); ask() }} className="mt-4 flex gap-2">
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about your business…" className="input" aria-label="Question" />
            <button type="submit" disabled={!input.trim() || busy} className="btn btn-primary" aria-label="Ask"><Send size={15} /></button>
          </form>
        </Card>
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-text"><Sparkles size={14} className="text-primary-bright" /> What it can help with</h3>
            <ul className="space-y-2 text-sm text-muted">
              <li>• Daily business & operations questions</li>
              <li>• Cash flow and runway planning</li>
              <li>• Customer / vendor relationship advice</li>
              <li>• Sales & profit improvement ideas</li>
            </ul>
          </Card>
          <Card>
            <h3 className="mb-2 text-sm font-bold text-text">AI mode</h3>
            <p className="text-xs text-muted">
              Currently using the <span className={provider === 'gemini' ? 'text-success' : 'text-warning'}>{provider === 'gemini' ? 'Gemini' : 'local'} engine</span>.
              {user?.plan === 'free' ? ' Each question costs 1 credit.' : ' Unlimited on your plan.'}
            </p>
          </Card>
        </div>
      </div>
    </ToolShell>
  )
}

// ---------- 3. Invoice Mismatch & Tax Checker ----------
export function ToolTaxChecker() {
  const [lines, setLines] = useState('Item A | 2 | 50\nItem B | 1 | 120')
  const [subtotal, setSubtotal] = useState('220')
  const [tax, setTax] = useState('26.4')
  const [discount, setDiscount] = useState('0')
  const [total, setTotal] = useState('246.4')
  const [taxRate, setTaxRate] = useState('12')
  const [issues, setIssues] = useState<Array<{ severity: 'error' | 'warn'; message: string }>>([])
  const [checked, setChecked] = useState(false)

  const check = () => {
    setChecked(true)
    const found: Array<{ severity: 'error' | 'warn'; message: string }> = []
    const parsed: Array<{ qty: number; unit: number }> = []
    lines.split('\n').forEach((l) => {
      const parts = l.split('|').map((p) => p.trim())
      if (parts.length >= 3) {
        const qty = parseFloat(parts[1])
        const unit = parseFloat(parts[2])
        if (Number.isFinite(qty) && Number.isFinite(unit)) parsed.push({ qty, unit })
      }
    })
    const lineSum = parsed.reduce((a, p) => a + p.qty * p.unit, 0)
    const sub = parseFloat(subtotal) || 0
    const t = parseFloat(tax) || 0
    const d = parseFloat(discount) || 0
    const tot = parseFloat(total) || 0
    const rate = parseFloat(taxRate) || 0

    if (parsed.length) {
      if (Math.abs(lineSum - sub) > 0.01) found.push({ severity: 'error', message: `Line items total ${lineSum.toFixed(2)} but subtotal is ${sub.toFixed(2)} — mismatch.` })
      else found.push({ severity: 'warn', message: 'Subtotal matches line items. Good.' })
    }
    const expectedTax = sub * (rate / 100)
    if (Math.abs(expectedTax - t) > 0.01) found.push({ severity: 'error', message: `Expected tax ${expectedTax.toFixed(2)} at ${rate}% but invoice says ${t.toFixed(2)}.` })
    else found.push({ severity: 'warn', message: 'Tax amount is consistent with the stated rate.' })
    const expectedTotal = sub - d + t
    if (Math.abs(expectedTotal - tot) > 0.01) found.push({ severity: 'error', message: `Expected total ${expectedTotal.toFixed(2)} but invoice says ${tot.toFixed(2)}.` })
    else found.push({ severity: 'warn', message: 'Total is consistent.' })
    if (!sub && !tot) found.push({ severity: 'error', message: 'No amounts provided — check the invoice.' })
    setIssues(found)
  }

  return (
    <ToolShell>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-bold text-text">Invoice details</h2>
          <div className="space-y-3">
            <Field label="Line items (desc | qty | unit price, one per line)"><textarea value={lines} onChange={(e) => setLines(e.target.value)} rows={3} className="input !font-mono !text-xs" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Subtotal"><input value={subtotal} onChange={(e) => setSubtotal(e.target.value)} className="input" inputMode="decimal" /></Field>
              <Field label="Tax amount"><input value={tax} onChange={(e) => setTax(e.target.value)} className="input" inputMode="decimal" /></Field>
              <Field label="Discount"><input value={discount} onChange={(e) => setDiscount(e.target.value)} className="input" inputMode="decimal" /></Field>
              <Field label="Total"><input value={total} onChange={(e) => setTotal(e.target.value)} className="input" inputMode="decimal" /></Field>
            </div>
            <Field label="Tax rate %"><input value={taxRate} onChange={(e) => setTaxRate(e.target.value)} className="input" inputMode="decimal" /></Field>
            <button onClick={check} className="btn btn-primary w-full"><Scale size={15} /> Check invoice</button>
          </div>
        </Card>
        <div className="space-y-4">
          {checked && (
            <ResultCard title="Report">
              {issues.length ? (
                <ul className="space-y-2.5">
                  {issues.map((iss, i) => (
                    <li key={i} className={clsx('flex items-start gap-2.5 rounded-sm border px-3.5 py-2.5 text-sm', iss.severity === 'error' ? 'border-danger/30 bg-danger/10 text-danger' : 'border-success/30 bg-success/10 text-success')}>
                      <AlertTriangle size={15} className={clsx('mt-0.5 shrink-0', iss.severity === 'error' ? 'text-danger' : 'text-success')} />
                      {iss.message}
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-muted">Enter invoice details and run the check.</p>}
            </ResultCard>
          )}
          <Card>
            <h3 className="mb-2 text-sm font-bold text-text">Why it matters</h3>
            <p className="text-xs leading-relaxed text-muted">A mismatched invoice can hide overcharges, incorrect tax, or duplicate line items. This checker reconciles line items, subtotal, tax, discount and total so you only pay what's correct.</p>
          </Card>
        </div>
      </div>
    </ToolShell>
  )
}

// ---------- 4. AI Payment Recovery & Follow-up Writer ----------
const TONES = [
  { id: 'polite', label: 'Polite' },
  { id: 'friendly', label: 'Friendly' },
  { id: 'firm', label: 'Firm' },
  { id: 'final', label: 'Final' },
]

export function ToolPaymentRecovery() {
  const [tone, setTone] = useState('friendly')
  const [customer, setCustomer] = useState('Jane Smith')
  const [amount, setAmount] = useState('245.00')
  const [days, setDays] = useState('14')
  const [channel, setChannel] = useState('Email')
  const [output, setOutput] = useState('')
  const [copied, setCopied] = useState(false)
  const { busy, run, provider } = useAiAction((inputs: any) =>
    `Write a ${inputs.tone} payment recovery ${inputs.channel.toLowerCase()} message for an overdue invoice. Customer: ${inputs.customer}. Amount due: ${inputs.amount}. Days overdue: ${inputs.days}. Keep it short, professional and actionable. Include a clear next step.`
  )
  const { downloadText } = useDownload()

  const generate = async () => {
    const res = await run({ tone, customer, amount, days, channel }, {})
    setOutput(res.text)
  }

  const copy = async () => {
    await navigator.clipboard?.writeText(output).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <ToolShell>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-bold text-text">Follow-up settings</h2>
          <div className="space-y-4">
            <div>
              <label className="label">Tone</label>
              <div className="flex flex-wrap gap-2">
                {TONES.map((t) => (
                  <button key={t.id} onClick={() => setTone(t.id)} className={clsx('chip', tone === t.id && '!border-primary/50 !text-text')}>{t.label}</button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Customer name"><input value={customer} onChange={(e) => setCustomer(e.target.value)} className="input" /></Field>
              <Field label="Amount due"><input value={amount} onChange={(e) => setAmount(e.target.value)} className="input" inputMode="decimal" /></Field>
              <Field label="Days overdue"><input value={days} onChange={(e) => setDays(e.target.value)} className="input" inputMode="numeric" /></Field>
              <Field label="Channel">
                <select value={channel} onChange={(e) => setChannel(e.target.value)} className="input">
                  <option>Email</option><option>SMS</option><option>WhatsApp</option>
                </select>
              </Field>
            </div>
            <button onClick={generate} disabled={busy} className="btn btn-primary w-full">
              {busy ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />} Generate {channel.toLowerCase()}
            </button>
          </div>
        </Card>
        <ResultCard
          title="Draft"
          action={output ? (
            <div className="flex gap-2">
              <button onClick={copy} className="btn btn-ghost !px-2.5 !py-1.5 text-xs">{copied ? <Check size={13} className="text-success" /> : <Copy size={13} />}</button>
              <button onClick={() => downloadText(`followup-${tone}.txt`, output)} className="btn btn-ghost !px-2.5 !py-1.5 text-xs"><Download size={13} /></button>
            </div>
          ) : undefined}
        >
          {output ? (
            <div className="whitespace-pre-wrap rounded-sm border border-white/[0.08] bg-white/[0.02] p-4 text-sm leading-relaxed text-text">{output}</div>
          ) : (
            <p className="py-10 text-center text-sm text-muted">Your message will appear here. Provider: <span className={provider === 'gemini' ? 'text-success' : 'text-warning'}>{provider === 'gemini' ? 'Gemini' : 'local'}</span></p>
          )}
        </ResultCard>
      </div>
    </ToolShell>
  )
}

// ---------- 5. Vendor Contract Summarizer ----------
export function ToolContractSummarizer() {
  const [contract, setContract] = useState('')
  const [output, setOutput] = useState('')
  const { busy, run } = useAiAction((inputs: any) =>
    `Summarize this vendor contract into: payment terms, renewal, termination, obligations of each party, key dates, and risks. Be concise and factual. Do not invent clauses that are not in the text.\n\nCONTRACT:\n${inputs.contract}`
  )
  const { downloadText } = useDownload()

  const generate = async () => {
    if (contract.trim().length < 40) return
    const res = await run({ contract }, {})
    setOutput(res.text)
  }

  return (
    <ToolShell>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-bold text-text">Paste contract text</h2>
          <textarea value={contract} onChange={(e) => setContract(e.target.value)} rows={12} placeholder="Paste the vendor contract text here…" className="input !font-mono !text-xs" />
          <button onClick={generate} disabled={busy || contract.trim().length < 40} className="btn btn-primary mt-4 w-full">
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />} Summarize contract
          </button>
          {contract.trim().length > 0 && contract.trim().length < 40 && <p className="mt-2 text-xs text-muted">Paste at least 40 characters to summarize.</p>}
        </Card>
        <ResultCard title="Summary" action={output ? <button onClick={() => downloadText('contract-summary.md', output)} className="btn btn-ghost !px-2.5 !py-1.5 text-xs"><Download size={13} /> MD</button> : undefined}>
          {output ? (
            <div className="whitespace-pre-wrap rounded-sm border border-white/[0.08] bg-white/[0.02] p-4 text-sm leading-relaxed text-text">{output}</div>
          ) : (
            <p className="py-10 text-center text-sm text-muted">Contract summary will appear here.</p>
          )}
        </ResultCard>
      </div>
    </ToolShell>
  )
}
