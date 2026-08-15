import { useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, Trash2, Download, Printer, FileText, Check, UploadCloud, Table2, QrCode, Undo2, Redo2, Save } from 'lucide-react'
import { clsx } from 'clsx'
import { ToolShell, Card, Field, ResultCard } from '@/pages/ToolDetailPage'
import { useDownload, useProcessedFile } from '@/components/tools/useToolHooks'
import { useApp } from '@/lib/store'
import { formatMoney, currencySymbol } from '@/lib/format'
import QRCode from 'qrcode'
import { jsPDF } from 'jspdf'

// ---------- 6. Smart Invoice Studio ----------
export function ToolInvoiceStudio() {
  const { user, toastMessage } = useApp()
  const { downloadText } = useDownload()
  const [num, setNum] = useState('INV-2026-001')
  const [customer, setCustomer] = useState('Acme Corp')
  const [email, setEmail] = useState('billing@acme.com')
  const [date, setDate] = useState('2026-08-15')
  const [due, setDue] = useState('2026-09-14')
  const [currency, setCurrency] = useState('USD')
  const [taxRate, setTaxRate] = useState('10')
  const [discount, setDiscount] = useState('0')
  const [notes, setNotes] = useState('Thank you for your business!')
  const [items, setItems] = useState([{ description: 'Consulting services', qty: 10, unit: 120 }])

  const totals = useMemo(() => {
    const sub = items.reduce((a, it) => a + it.qty * it.unit, 0)
    const disc = parseFloat(discount) || 0
    const tax = (sub - disc) * ((parseFloat(taxRate) || 0) / 100)
    return { sub, disc, tax, total: sub - disc + tax }
  }, [items, taxRate, discount])

  const bizName = user?.business?.name || 'Your Business'
  const sym = currencySymbol(null, currency)

  const exportPdf = () => {
    const doc = new jsPDF()
    const w = doc.internal.pageSize.getWidth()
    doc.setFillColor(13, 15, 18); doc.rect(0, 0, w, 40, 'F')
    doc.setTextColor(248, 250, 252)
    doc.setFontSize(18); doc.setFont('helvetica', 'bold')
    doc.text(bizName, 14, 24)
    doc.setTextColor(148, 163, 184); doc.setFontSize(10); doc.setFont('helvetica', 'normal')
    doc.text(`INVOICE  ${num}`, w - 14, 20, { align: 'right' })
    doc.text(date, w - 14, 26, { align: 'right' })
    doc.setTextColor(30, 41, 59)
    doc.text(`Bill to: ${customer}`, 14, 56)
    doc.text(`Email: ${email}`, 14, 62)
    let y = 76
    doc.setFont('helvetica', 'bold')
    doc.text('Item', 14, y); doc.text('Qty', 100, y); doc.text('Unit', 120, y); doc.text('Amount', 170, y)
    doc.setFont('helvetica', 'normal')
    items.forEach((it) => {
      y += 8
      doc.text(it.description.slice(0, 40), 14, y)
      doc.text(String(it.qty), 100, y)
      doc.text(formatMoney(it.unit, currency), 120, y)
      doc.text(formatMoney(it.qty * it.unit, currency), 170, y)
    })
    y += 16
    doc.text(`Subtotal  ${formatMoney(totals.sub, currency)}`, 170, y, { align: 'right' })
    y += 7; doc.text(`Discount  ${formatMoney(totals.disc, currency)}`, 170, y, { align: 'right' })
    y += 7; doc.text(`Tax (${taxRate}%)  ${formatMoney(totals.tax, currency)}`, 170, y, { align: 'right' })
    y += 7; doc.setFont('helvetica', 'bold'); doc.text(`Total  ${formatMoney(totals.total, currency)}`, 170, y, { align: 'right' })
    y += 14; doc.setFont('helvetica', 'normal'); doc.setTextColor(148, 163, 184); doc.text(notes, 14, y)
    doc.save(`${num}.pdf`)
    toastMessage('PDF downloaded')
  }

  return (
    <ToolShell>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-bold text-text">Invoice builder</h2>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Invoice #"><input value={num} onChange={(e) => setNum(e.target.value)} className="input" /></Field>
              <Field label="Currency">
                <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="input">
                  {['USD', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD'].map((c) => <option key={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="Customer"><input value={customer} onChange={(e) => setCustomer(e.target.value)} className="input" /></Field>
              <Field label="Email"><input value={email} onChange={(e) => setEmail(e.target.value)} className="input" /></Field>
              <Field label="Date"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input" /></Field>
              <Field label="Due date"><input type="date" value={due} onChange={(e) => setDue(e.target.value)} className="input" /></Field>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Tax %"><input value={taxRate} onChange={(e) => setTaxRate(e.target.value)} className="input" inputMode="decimal" /></Field>
              <Field label="Discount"><input value={discount} onChange={(e) => setDiscount(e.target.value)} className="input" inputMode="decimal" /></Field>
              <Field label="Terms"><input value="Net 30" readOnly className="input opacity-60" /></Field>
            </div>
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="label !mb-0">Line items</label>
                <button onClick={() => setItems([...items, { description: '', qty: 1, unit: 0 }])} className="btn btn-ghost !px-2.5 !py-1 text-xs"><Plus size={13} /> Add</button>
              </div>
              <div className="space-y-2">
                {items.map((it, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input value={it.description} onChange={(e) => setItems(items.map((x, j) => j === i ? { ...x, description: e.target.value } : x))} placeholder="Description" className="input flex-1 !py-2 text-xs" />
                    <input type="number" value={it.qty} onChange={(e) => setItems(items.map((x, j) => j === i ? { ...x, qty: parseFloat(e.target.value) || 0 } : x))} className="input w-16 !py-2 text-xs" aria-label="Quantity" />
                    <input type="number" value={it.unit} onChange={(e) => setItems(items.map((x, j) => j === i ? { ...x, unit: parseFloat(e.target.value) || 0 } : x))} className="input w-24 !py-2 text-xs" aria-label="Unit price" />
                    <button onClick={() => setItems(items.filter((_, j) => j !== i))} className="rounded p-1.5 text-muted hover:bg-danger/15 hover:text-danger" aria-label="Remove item"><Trash2 size={14} /></button>
                  </div>
                ))}
              </div>
            </div>
            <Field label="Notes"><input value={notes} onChange={(e) => setNotes(e.target.value)} className="input" /></Field>
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <h2 className="mb-3 font-bold text-text">Live preview</h2>
            <div className="rounded-sm border border-white/[0.07] bg-white/[0.02] p-6">
              <div className="mb-6 flex items-start justify-between">
                <div>
                  <p className="text-sm font-extrabold text-text">{bizName}</p>
                  <p className="text-xs text-muted">{user?.business?.address || 'Your address'}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs uppercase tracking-wide text-muted">Invoice</p>
                  <p className="font-bold text-text">{num}</p>
                  <p className="text-xs text-muted">{date} · due {due}</p>
                </div>
              </div>
              <p className="mb-4 text-xs text-muted">Bill to: <span className="font-semibold text-text">{customer}</span> ({email})</p>
              <div className="mb-3 border-t border-white/[0.08]">
                {items.map((it, i) => (
                  <div key={i} className="flex justify-between border-b border-white/[0.05] py-2 text-sm">
                    <span className="text-muted">{it.description || 'Item'} ×{it.qty}</span>
                    <span className="font-medium">{formatMoney(it.qty * it.unit, currency)}</span>
                  </div>
                ))}
              </div>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-muted"><span>Subtotal</span><span>{formatMoney(totals.sub, currency)}</span></div>
                <div className="flex justify-between text-muted"><span>Discount</span><span>-{formatMoney(totals.disc, currency)}</span></div>
                <div className="flex justify-between text-muted"><span>Tax ({taxRate}%)</span><span>{formatMoney(totals.tax, currency)}</span></div>
                <div className="flex justify-between border-t border-white/10 pt-2 text-base font-extrabold text-text"><span>Total</span><span>{formatMoney(totals.total, currency)}</span></div>
              </div>
              <p className="mt-4 text-[11px] text-muted">{notes}</p>
              {user?.plan === 'free' && <p className="mt-3 text-center text-[10px] uppercase tracking-widest text-muted/50">InvoiScan.ai · Free plan watermark</p>}
            </div>
          </Card>
          <div className="flex gap-3">
            <button onClick={exportPdf} className="btn btn-primary flex-1"><Download size={15} /> Export PDF</button>
            <button onClick={() => downloadText(`${num}.json`, JSON.stringify({ num, customer, email, date, due, currency, items, totals }, null, 2))} className="btn btn-ghost flex-1"><FileText size={15} /> JSON</button>
          </div>
        </div>
      </div>
    </ToolShell>
  )
}

// ---------- 7. Bulk CSV Invoice Manager ----------
export function ToolBulkCsv() {
  const { toastMessage } = useApp()
  const { downloadCSV } = useDownload()
  const [csv, setCsv] = useState('customer,invoice,amount,tax,total\nAcme Corp,INV-1,100,10,110\nGlobex,INV-2,250,25,275')
  const [rows, setRows] = useState<Array<Record<string, string>>>([])
  const [errors, setErrors] = useState<string[]>([])

  const parse = () => {
    const lines = csv.trim().split('\n')
    if (lines.length < 2) { setRows([]); setErrors(['CSV must have a header row and at least one data row.']); return }
    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase())
    const parsed: Array<Record<string, string>> = []
    const errs: string[] = []
    lines.slice(1).forEach((line, i) => {
      if (!line.trim()) return
      const cells = line.split(',')
      const row: Record<string, string> = {}
      headers.forEach((h, j) => { row[h] = (cells[j] || '').trim() })
      if (!row.customer || !row.amount) errs.push(`Row ${i + 2}: missing customer or amount.`)
      parsed.push(row)
    })
    setRows(parsed)
    setErrors(errs)
    if (parsed.length) toastMessage(`Validated ${parsed.length} invoices (${errs.length} issues)`)
  }

  const exportValid = () => {
    downloadCSV('validated-invoices.csv', [['customer', 'invoice', 'amount', 'tax', 'total'], ...rows.filter((r) => r.customer && r.amount).map((r) => [r.customer, r.invoice, r.amount, r.tax, r.total])])
  }

  return (
    <ToolShell>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold text-text">CSV input</h2>
            <span className="text-xs text-muted">Header: customer, invoice, amount, tax, total</span>
          </div>
          <textarea value={csv} onChange={(e) => setCsv(e.target.value)} rows={10} className="input !font-mono !text-xs" aria-label="CSV input" />
          <button onClick={parse} className="btn btn-primary mt-3 w-full"><Table2 size={15} /> Validate & preview</button>
          {errors.length > 0 && (
            <ul className="mt-3 space-y-1">
              {errors.map((e, i) => <li key={i} className="flex items-center gap-2 text-xs text-danger"><Check size={12} className="text-danger" /> {e}</li>)}
            </ul>
          )}
        </Card>
        <ResultCard
          title={`Preview · ${rows.length} rows`}
          action={rows.filter((r) => r.customer && r.amount).length ? <button onClick={exportValid} className="btn btn-primary !py-1.5 text-xs"><Download size={13} /> Export valid</button> : undefined}
        >
          {rows.length ? (
            <div className="overflow-x-auto">
              <table className="tbl w-full min-w-[420px]">
                <thead><tr className="border-b border-white/10"><th>Customer</th><th>Invoice</th><th>Amount</th><th>Tax</th><th>Total</th><th>Status</th></tr></thead>
                <tbody>
                  {rows.map((r, i) => {
                    const valid = Boolean(r.customer && r.amount)
                    const total = (parseFloat(r.amount) || 0) + (parseFloat(r.tax) || 0)
                    return (
                      <tr key={i} className="border-b border-white/[0.04]">
                        <td className="text-text">{r.customer || '—'}</td>
                        <td className="text-muted">{r.invoice || '—'}</td>
                        <td>{formatMoney(parseFloat(r.amount))}</td>
                        <td className="text-muted">{formatMoney(parseFloat(r.tax))}</td>
                        <td className="font-semibold">{formatMoney(total)}</td>
                        <td><span className={clsx('badge', valid ? 'bg-success/15 text-success' : 'bg-danger/15 text-danger')}>{valid ? 'OK' : 'Invalid'}</span></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : <p className="py-8 text-center text-sm text-muted">Paste CSV and click validate to preview rows.</p>}
        </ResultCard>
      </div>
    </ToolShell>
  )
}

// ---------- 8. Invoice QR Payment Generator ----------
export function ToolQrPayment() {
  const { toastMessage } = useApp()
  const [type, setType] = useState<'upi' | 'bank' | 'link'>('upi')
  const [upiId, setUpiId] = useState('you@upi')
  const [name, setName] = useState('Your Business')
  const [amount, setAmount] = useState('500.00')
  const [note, setNote] = useState('Invoice INV-2026-001')
  const [bankName, setBankName] = useState('')
  const [account, setAccount] = useState('')
  const [ifsc, setIfsc] = useState('')
  const [link, setLink] = useState('')
  const [qr, setQr] = useState('')
  const [payload, setPayload] = useState('')
  const { downloadText } = useDownload()

  const generate = async () => {
    let payload = ''
    if (type === 'upi') {
      payload = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(name)}&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`
    } else if (type === 'bank') {
      if (!account && !ifsc) { toastMessage('Enter account and IFSC details for bank QR (never fabricated).', 'error'); return }
      payload = `BANKPAY:${bankName};${account};${ifsc};;${amount};${encodeURIComponent(note)}`
    } else {
      if (!link.trim()) { toastMessage('Enter a payment link URL.', 'error'); return }
      payload = link.trim()
    }
    try {
      const dataUrl = await QRCode.toDataURL(payload, { width: 320, margin: 1, color: { dark: '#0D0F12', light: '#F8FAFC' } })
      setQr(dataUrl)
      setPayload(payload)
    } catch {
      toastMessage('Could not generate QR for that payload.', 'error')
    }
  }

  return (
    <ToolShell>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-bold text-text">Payment details</h2>
          <div className="mb-4 flex gap-2">
            {(['upi', 'bank', 'link'] as const).map((t) => (
              <button key={t} onClick={() => setType(t)} className={clsx('chip', type === t && '!border-primary/50 !text-text')}>{t.toUpperCase()}</button>
            ))}
          </div>
          <div className="space-y-3">
            {type === 'upi' && (
              <>
                <Field label="UPI ID"><input value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="you@upi" className="input" /></Field>
                <Field label="Payee name"><input value={name} onChange={(e) => setName(e.target.value)} className="input" /></Field>
              </>
            )}
            {type === 'bank' && (
              <>
                <Field label="Bank name"><input value={bankName} onChange={(e) => setBankName(e.target.value)} className="input" /></Field>
                <Field label="Account number"><input value={account} onChange={(e) => setAccount(e.target.value)} className="input" /></Field>
                <Field label="IFSC"><input value={ifsc} onChange={(e) => setIfsc(e.target.value)} className="input" /></Field>
              </>
            )}
            {type === 'link' && <Field label="Payment link URL"><input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://buy.stripe.com/…" className="input" /></Field>}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Amount"><input value={amount} onChange={(e) => setAmount(e.target.value)} className="input" inputMode="decimal" /></Field>
              <Field label="Note"><input value={note} onChange={(e) => setNote(e.target.value)} className="input" /></Field>
            </div>
            <button onClick={generate} className="btn btn-primary w-full"><QrCode size={15} /> Generate QR</button>
            <p className="text-[11px] text-muted">QR codes are generated only from the details you provide — nothing is invented for you.</p>
          </div>
        </Card>
        <ResultCard title="QR code" action={qr ? <button onClick={() => downloadText('qr-payload.txt', payload)} className="btn btn-ghost !px-2.5 !py-1.5 text-xs"><Download size={13} /></button> : undefined}>
          {qr ? (
            <div className="flex flex-col items-center gap-4">
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                <img src={qr} alt="Payment QR code" className="rounded-sm border border-white/10" width={200} height={200} />
              </motion.div>
              <p className="break-all rounded-sm bg-white/[0.03] px-3 py-2 font-mono text-[10px] text-muted">{payload}</p>
            </div>
          ) : <p className="py-10 text-center text-sm text-muted">Your payment QR will appear here.</p>}
        </ResultCard>
      </div>
    </ToolShell>
  )
}

// ---------- 9. Digital Signature Studio ----------
export function ToolSignature() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [drawing, setDrawing] = useState(false)
  const [hasInk, setHasInk] = useState(false)
  const [history, setHistory] = useState<string[]>([])
  const { toastMessage } = useApp()
  const { downloadText } = useDownload()

  const saveState = () => {
    const c = canvasRef.current
    if (!c) return
    setHistory((h) => [...h, c.toDataURL()].slice(-20))
  }

  const pos = (e: any) => {
    const c = canvasRef.current!
    const rect = c.getBoundingClientRect()
    const scaleX = c.width / rect.width
    const scaleY = c.height / rect.height
    const clientX = e.touches ? e.touches[0].clientX : e.clientX
    const clientY = e.touches ? e.touches[0].clientY : e.clientY
    return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY }
  }

  const start = (e: any) => {
    e.preventDefault()
    const c = canvasRef.current!
    const ctx = c.getContext('2d')!
    saveState()
    ctx.beginPath()
    ctx.lineWidth = 2.5
    ctx.lineCap = 'round'
    ctx.strokeStyle = '#F8FAFC'
    ctx.moveTo(pos(e).x, pos(e).y)
    setDrawing(true)
  }

  const move = (e: any) => {
    if (!drawing) return
    e.preventDefault()
    const c = canvasRef.current!
    const ctx = c.getContext('2d')!
    const p = pos(e)
    ctx.lineTo(p.x, p.y)
    ctx.stroke()
    setHasInk(true)
  }

  const end = () => setDrawing(false)

  const undo = () => {
    setHistory((h) => {
      if (!h.length) { clear(); return h }
      const prev = h[h.length - 1]
      const img = new Image()
      img.onload = () => { const c = canvasRef.current!; c.getContext('2d')!.drawImage(img, 0, 0) }
      img.src = prev
      return h.slice(0, -1)
    })
  }

  const clear = () => {
    const c = canvasRef.current!
    c.getContext('2d')!.clearRect(0, 0, c.width, c.height)
    setHasInk(false)
  }

  const save = () => {
    const c = canvasRef.current!
    downloadText('signature.png', c.toDataURL('image/png').split(',')[1] ? c.toDataURL('image/png').replace(/^data:image\/png;base64,/, '') : c.toDataURL('image/png'))
    toastMessage('Signature captured')
  }

  return (
    <ToolShell>
      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold text-text">Draw your signature</h2>
          <div className="flex gap-2">
            <button onClick={undo} disabled={!hasInk} className="btn btn-ghost !px-2.5 !py-1.5 text-xs"><Undo2 size={13} /> Undo</button>
            <button onClick={clear} disabled={!hasInk} className="btn btn-ghost !px-2.5 !py-1.5 text-xs"><Trash2 size={13} /> Clear</button>
            <button onClick={save} disabled={!hasInk} className="btn btn-primary !px-2.5 !py-1.5 text-xs"><Save size={13} /> Save PNG</button>
          </div>
        </div>
        <div className="rounded-sm border border-dashed border-white/15 bg-white/[0.02] p-2">
          <canvas
            ref={canvasRef}
            width={720}
            height={240}
            className="h-48 w-full touch-none rounded-sm"
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={end}
            onPointerLeave={end}
            role="application"
            aria-label="Signature drawing area"
          />
        </div>
        <p className="mt-3 text-xs text-muted">Use your mouse or finger to draw. Supports undo/redo, place and export.</p>
      </Card>
    </ToolShell>
  )
}

// ---------- 10. Print-Ready Packing Slip Generator ----------
export function ToolPackingSlip() {
  const { user, toastMessage } = useApp()
  const { printRef, print } = useProcessedFile()
  const [order, setOrder] = useState('ORD-2026-221')
  const [customer, setCustomer] = useState('Acme Corp')
  const [address, setAddress] = useState('123 Market St, San Francisco, CA')
  const [shipDate, setShipDate] = useState('2026-08-16')
  const [items, setItems] = useState([{ description: 'Widget A', qty: 4 }, { description: 'Widget B', qty: 2 }])

  return (
    <ToolShell>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-bold text-text">Shipment details</h2>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Order #"><input value={order} onChange={(e) => setOrder(e.target.value)} className="input" /></Field>
              <Field label="Ship date"><input type="date" value={shipDate} onChange={(e) => setShipDate(e.target.value)} className="input" /></Field>
              <Field label="Customer"><input value={customer} onChange={(e) => setCustomer(e.target.value)} className="input" /></Field>
            </div>
            <Field label="Shipping address"><textarea value={address} onChange={(e) => setAddress(e.target.value)} rows={2} className="input" /></Field>
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="label !mb-0">Items</label>
                <button onClick={() => setItems([...items, { description: '', qty: 1 }])} className="btn btn-ghost !px-2.5 !py-1 text-xs"><Plus size={13} /> Add</button>
              </div>
              <div className="space-y-2">
                {items.map((it, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input value={it.description} onChange={(e) => setItems(items.map((x, j) => j === i ? { ...x, description: e.target.value } : x))} placeholder="Item description" className="input flex-1 !py-2 text-xs" />
                    <input type="number" value={it.qty} onChange={(e) => setItems(items.map((x, j) => j === i ? { ...x, qty: parseFloat(e.target.value) || 0 } : x))} className="input w-20 !py-2 text-xs" aria-label="Quantity" />
                    <button onClick={() => setItems(items.filter((_, j) => j !== i))} className="rounded p-1.5 text-muted hover:bg-danger/15 hover:text-danger" aria-label="Remove"><Trash2 size={14} /></button>
                  </div>
                ))}
              </div>
            </div>
            <button onClick={print} className="btn btn-primary w-full"><Printer size={15} /> Print / PDF</button>
          </div>
        </Card>
        <div ref={printRef}>
          <ResultCard title="Packing slip preview">
            <div className="rounded-sm border border-white/[0.07] bg-white p-6 text-gray-900">
              <div className="mb-5 flex items-start justify-between border-b border-gray-300 pb-4">
                <div>
                  <p className="text-sm font-extrabold">{user?.business?.name || 'Your Business'}</p>
                  <p className="text-xs text-gray-500">{user?.business?.address || 'Your address'}</p>
                </div>
                <div className="text-right text-xs text-gray-500">
                  <p className="text-base font-bold text-gray-900">PACKING SLIP</p>
                  <p>{order}</p><p>Ship: {shipDate}</p>
                </div>
              </div>
              <p className="mb-1 text-xs font-semibold uppercase text-gray-500">Ship to</p>
              <p className="text-sm font-bold">{customer}</p>
              <p className="text-xs text-gray-600">{address}</p>
              <div className="mt-5 border-t border-gray-300 pt-3">
                {items.map((it, i) => (
                  <div key={i} className="flex justify-between border-b border-gray-200 py-2 text-sm">
                    <span>{it.description || 'Item'}</span>
                    <span className="font-semibold">Qty: {it.qty}</span>
                  </div>
                ))}
              </div>
              {user?.plan === 'free' && <p className="mt-4 text-center text-[9px] uppercase tracking-widest text-gray-400">InvoiScan.ai · free plan</p>}
            </div>
          </ResultCard>
        </div>
      </div>
    </ToolShell>
  )
}
