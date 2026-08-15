import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, Trash2, Download, TrendingUp, Scale } from 'lucide-react'
import { clsx } from 'clsx'
import { ToolShell, Card, Field, ResultCard } from '@/pages/ToolDetailPage'
import { useDownload } from '@/components/tools/useToolHooks'
import { useApp } from '@/lib/store'
import { formatMoney } from '@/lib/format'
import { ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip as RTooltip } from 'recharts'

const COLORS = ['#A855F7', '#06B6D4', '#22C55E', '#F59E0B', '#C084FC', '#22D3EE', '#EF4444', '#94A3B8']

// ---------- 11. Expense Intelligence & P&L Dashboard ----------
interface PnlEntry { id: string; label: string; amount: number; type: 'income' | 'expense' }

const DEFAULT_ENTRIES: PnlEntry[] = [
  { id: 'e1', label: 'Client invoices', amount: 4850, type: 'income' },
  { id: 'e2', label: 'Consulting', amount: 1200, type: 'income' },
  { id: 'e3', label: 'Software subscriptions', amount: 420, type: 'expense' },
  { id: 'e4', label: 'Payroll', amount: 1800, type: 'expense' },
  { id: 'e5', label: 'Marketing', amount: 350, type: 'expense' },
  { id: 'e6', label: 'Office & travel', amount: 240, type: 'expense' },
]

export function ToolExpensePnl() {
  const { toastMessage } = useApp()
  const { downloadCSV } = useDownload()
  const [entries, setEntries] = useState<PnlEntry[]>(() => {
    try { return JSON.parse(localStorage.getItem('iv_pnl') || '')?.length ? JSON.parse(localStorage.getItem('iv_pnl')!) : DEFAULT_ENTRIES } catch { return DEFAULT_ENTRIES }
  })
  const [label, setLabel] = useState('')
  const [amount, setAmount] = useState('')
  const [type, setType] = useState<'income' | 'expense'>('income')

  useEffect(() => { localStorage.setItem('iv_pnl', JSON.stringify(entries)) }, [entries])

  const totals = useMemo(() => {
    const income = entries.filter((e) => e.type === 'income').reduce((a, e) => a + e.amount, 0)
    const expense = entries.filter((e) => e.type === 'expense').reduce((a, e) => a + e.amount, 0)
    return { income, expense, profit: income - expense, margin: income ? ((income - expense) / income) * 100 : 0 }
  }, [entries])

  const catData = useMemo(() => entries.filter((e) => e.type === 'expense').map((e) => ({ name: e.label, value: e.amount })), [entries])
  const barData = useMemo(() => [
    { name: 'Income', value: totals.income },
    { name: 'Expenses', value: totals.expense },
    { name: 'Profit', value: totals.profit },
  ], [totals])

  const add = () => {
    const amt = parseFloat(amount)
    if (!label.trim() || !Number.isFinite(amt) || amt <= 0) { toastMessage('Enter a label and a positive amount.', 'error'); return }
    setEntries([...entries, { id: `e${Date.now()}`, label: label.trim(), amount: amt, type }])
    setLabel(''); setAmount('')
  }

  const remove = (id: string) => setEntries(entries.filter((e) => e.id !== id))

  return (
    <ToolShell>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <h2 className="mb-3 font-bold text-text">Add entry</h2>
          <div className="space-y-3">
            <div className="flex gap-2">
              <button onClick={() => setType('income')} className={clsx('chip flex-1', type === 'income' && '!border-success/50 !text-success')}>Income</button>
              <button onClick={() => setType('expense')} className={clsx('chip flex-1', type === 'expense' && '!border-danger/50 !text-danger')}>Expense</button>
            </div>
            <Field label="Label"><input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Consulting" className="input" /></Field>
            <Field label="Amount"><input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className="input" inputMode="decimal" /></Field>
            <button onClick={add} className="btn btn-primary w-full"><Plus size={15} /> Add entry</button>
          </div>
          <div className="mt-4">
            <div className="mb-2 flex justify-between text-sm"><span className="text-muted">Entries</span><span className="text-muted">{entries.length}</span></div>
            <div className="max-h-56 space-y-1.5 overflow-y-auto">
              {entries.map((e) => (
                <div key={e.id} className="flex items-center justify-between rounded-sm bg-white/[0.03] px-3 py-2 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-text">{e.label}</p>
                    <p className={clsx('text-xs', e.type === 'income' ? 'text-success' : 'text-danger')}>{e.type === 'income' ? '+' : '−'}{formatMoney(e.amount)}</p>
                  </div>
                  <button onClick={() => remove(e.id)} className="rounded p-1 text-muted hover:text-danger" aria-label="Remove"><Trash2 size={13} /></button>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Income', value: totals.income, tone: 'text-success' },
              { label: 'Expenses', value: totals.expense, tone: 'text-danger' },
              { label: 'Net profit', value: totals.profit, tone: totals.profit >= 0 ? 'text-primary-bright' : 'text-danger' },
            ].map((s) => (
              <Card key={s.label} className="!p-4 text-center">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">{s.label}</p>
                <p className={clsx('mt-1 text-lg font-extrabold', s.tone)}>{formatMoney(s.value)}</p>
              </Card>
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <h3 className="mb-3 text-sm font-bold text-text">Expense categories</h3>
              {catData.length ? (
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={catData} dataKey="value" nameKey="name" innerRadius={40} outerRadius={75}>
                        {catData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <RTooltip contentStyle={{ background: '#1B1F29', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 14, fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : <p className="py-10 text-center text-sm text-muted">No expenses yet.</p>}
            </Card>
            <Card>
              <h3 className="mb-3 text-sm font-bold text-text">P&L summary</h3>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData}>
                    <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                    <RTooltip contentStyle={{ background: '#1B1F29', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 14, fontSize: 12 }} />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                      {barData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
          <div className="flex gap-3">
            <button onClick={() => downloadCSV('pnl-report.csv', [['label', 'type', 'amount'], ...entries.map((e) => [e.label, e.type, String(e.amount)]), ['', '', ''], ['income', '', String(totals.income)], ['expense', '', String(totals.expense)], ['profit', '', String(totals.profit)]])} className="btn btn-ghost flex-1"><Download size={15} /> Export CSV</button>
            <button onClick={() => toastMessage('Data saved locally on your device')} className="btn btn-ghost flex-1">Local persistence</button>
          </div>
        </div>
      </div>
    </ToolShell>
  )
}

// ---------- 12. Profit Margin & Markup Calculator ----------
export function ToolMargin() {
  const [cost, setCost] = useState('50')
  const [price, setPrice] = useState('80')
  const [qty, setQty] = useState('10')
  const [discount, setDiscount] = useState('0')
  const [tax, setTax] = useState('8')
  const [result, setResult] = useState<Record<string, number> | null>(null)

  const calc = () => {
    const c = parseFloat(cost) || 0
    const p = parseFloat(price) || 0
    const q = parseFloat(qty) || 1
    const d = parseFloat(discount) || 0
    const t = parseFloat(tax) || 0
    const effPrice = p * (1 - d / 100)
    const gross = (effPrice - c) * q
    const margin = effPrice > 0 ? ((effPrice - c) / effPrice) * 100 : 0
    const markup = c > 0 ? ((effPrice - c) / c) * 100 : 0
    const breakEven = margin !== 0 ? c * q / (margin / 100) : 0
    const totalTax = effPrice * q * (t / 100)
    const grandTotal = effPrice * q + totalTax
    setResult({ cost: c, price: p, effPrice, qty: q, gross, margin, markup, breakEven, totalTax, grandTotal })
  }

  return (
    <ToolShell>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-bold text-text">Cost & price</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Unit cost"><input value={cost} onChange={(e) => setCost(e.target.value)} className="input" inputMode="decimal" /></Field>
            <Field label="Selling price"><input value={price} onChange={(e) => setPrice(e.target.value)} className="input" inputMode="decimal" /></Field>
            <Field label="Quantity"><input value={qty} onChange={(e) => setQty(e.target.value)} className="input" inputMode="decimal" /></Field>
            <Field label="Discount %"><input value={discount} onChange={(e) => setDiscount(e.target.value)} className="input" inputMode="decimal" /></Field>
            <Field label="Tax %"><input value={tax} onChange={(e) => setTax(e.target.value)} className="input" inputMode="decimal" /></Field>
          </div>
          <button onClick={calc} className="btn btn-primary mt-4 w-full"><Scale size={15} /> Calculate</button>
        </Card>
        <div className="space-y-3">
          {result && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <ResultCard title="Results">
                <div className="grid grid-cols-2 gap-4">
                  {[
                    ['Margin', `${result.margin.toFixed(1)}%`, 'text-primary-bright'],
                    ['Markup', `${result.markup.toFixed(1)}%`, 'text-accent-bright'],
                    ['Gross profit', formatMoney(result.gross), 'text-success'],
                    ['Break-even', formatMoney(result.breakEven), 'text-warning'],
                    ['Effective price', formatMoney(result.effPrice), ''],
                    ['Grand total', formatMoney(result.grandTotal), 'text-primary-bright'],
                  ].map(([k, v, tone]) => (
                    <div key={k}>
                      <p className="text-xs uppercase tracking-wide text-muted">{k}</p>
                      <p className={clsx('text-lg font-extrabold text-text', tone)}>{v}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4">
                  <div className="mb-1 flex justify-between text-xs"><span className="text-muted">Margin health</span><span className={result.margin >= 20 ? 'text-success' : result.margin >= 10 ? 'text-warning' : 'text-danger'}>{result.margin >= 20 ? 'Healthy' : result.margin >= 10 ? 'Thin' : 'At risk'}</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/[0.07]">
                    <motion.div className="h-full rounded-full bg-brand-gradient" initial={{ width: 0 }} animate={{ width: `${Math.min(100, Math.max(0, result.margin))}%` }} transition={{ duration: 0.8 }} />
                  </div>
                </div>
              </ResultCard>
            </motion.div>
          )}
          <Card>
            <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-text"><TrendingUp size={14} className="text-accent-bright" /> How it's computed</h3>
            <p className="text-xs leading-relaxed text-muted">Margin = (price − cost) ÷ price. Markup = (price − cost) ÷ cost. Break-even = total cost ÷ margin. All local math — no credits consumed.</p>
          </Card>
        </div>
      </div>
    </ToolShell>
  )
}

// ---------- 13. Multi-Currency Invoice Converter ----------
const CURRENCIES: Record<string, number> = { USD: 1, EUR: 0.92, GBP: 0.79, INR: 83.5, JPY: 155, AUD: 1.52, CAD: 1.37, AED: 3.67, SGD: 1.35 }

export function ToolMultiCurrency() {
  const { toastMessage } = useApp()
  const [amount, setAmount] = useState('1000')
  const [from, setFrom] = useState('USD')
  const [to, setTo] = useState('EUR')
  const [rate, setRate] = useState('0.92')
  const [manual, setManual] = useState(false)
  const [converted, setConverted] = useState<number | null>(null)

  useEffect(() => {
    if (!manual) setRate(String(CURRENCIES[to] / CURRENCIES[from]))
  }, [from, to, manual])

  const convert = () => {
    const amt = parseFloat(amount)
    const r = parseFloat(rate)
    if (!Number.isFinite(amt) || !Number.isFinite(r) || r <= 0) { toastMessage('Enter a valid amount and rate.', 'error'); return }
    setConverted(amt * r)
  }

  return (
    <ToolShell>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-bold text-text">Convert</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label="From">
              <select value={from} onChange={(e) => setFrom(e.target.value)} className="input">{Object.keys(CURRENCIES).map((c) => <option key={c}>{c}</option>)}</select>
            </Field>
            <Field label="To">
              <select value={to} onChange={(e) => setTo(e.target.value)} className="input">{Object.keys(CURRENCIES).map((c) => <option key={c}>{c}</option>)}</select>
            </Field>
          </div>
          <Field label="Amount"><input value={amount} onChange={(e) => setAmount(e.target.value)} className="input" inputMode="decimal" /></Field>
          <div className="mt-1 flex items-center justify-between">
            <label className="text-xs text-muted">Manual rate override</label>
            <button onClick={() => setManual(!manual)} role="switch" aria-checked={manual} className={clsx('relative h-5 w-9 rounded-full transition-colors', manual ? 'bg-primary' : 'bg-white/10')}>
              <span className={clsx('absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all', manual ? 'left-[18px]' : 'left-0.5')} />
            </button>
          </div>
          <Field label="Exchange rate"><input value={rate} onChange={(e) => setRate(e.target.value)} className={clsx('input', manual ? '' : 'opacity-60')} inputMode="decimal" /></Field>
          <button onClick={convert} className="btn btn-primary mt-4 w-full">Convert</button>
          <p className="mt-2 text-[11px] text-muted">Built-in rates are approximate and may be stale — always verify with your bank. Manual override labels it as your value.</p>
        </Card>
        <ResultCard title="Converted amount">
          {converted !== null ? (
            <div className="py-6 text-center">
              <p className="text-sm text-muted">{formatMoney(parseFloat(amount), from)} {from}</p>
              <p className="my-2 text-3xl font-extrabold text-gradient">{formatMoney(converted, to)} {to}</p>
              <p className="text-xs text-muted">at rate {parseFloat(rate).toFixed(4)} {manual ? '· manual override' : '· built-in estimate'}</p>
              {!manual && <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-warning/10 px-2.5 py-0.5 text-[11px] text-warning">Rates are estimates — confirm before invoicing</p>}
            </div>
          ) : <p className="py-10 text-center text-sm text-muted">Converted amount will appear here.</p>}
        </ResultCard>
      </div>
    </ToolShell>
  )
}

// ---------- 14. Dynamic US Sales Tax Calculator ----------
const STATE_RATES: Record<string, { rate: number; name: string }> = {
  AL: { rate: 0.09, name: 'Alabama' }, AK: { rate: 0.0176, name: 'Alaska' }, AZ: { rate: 0.0826, name: 'Arizona' },
  CA: { rate: 0.0725, name: 'California' }, CO: { rate: 0.029, name: 'Colorado' }, FL: { rate: 0.07, name: 'Florida' },
  GA: { rate: 0.04, name: 'Georgia' }, IL: { rate: 0.0625, name: 'Illinois' }, IN: { rate: 0.07, name: 'Indiana' },
  NY: { rate: 0.04, name: 'New York' }, TX: { rate: 0.0625, name: 'Texas' }, WA: { rate: 0.065, name: 'Washington' },
}

const CATEGORY_ADJUST: Record<string, number> = { General: 0, Food: -0.02, Clothing: 0, Digital: 0.01, Services: 0 }

export function ToolSalesTax() {
  const [state, setState] = useState('CA')
  const [amount, setAmount] = useState('150.00')
  const [category, setCategory] = useState('General')
  const [override, setOverride] = useState('')
  const [calc, setCalc] = useState<{ rate: number; tax: number; total: number; note: string } | null>(null)

  const compute = () => {
    const amt = parseFloat(amount) || 0
    const base = STATE_RATES[state]?.rate || 0.0725
    const adj = CATEGORY_ADJUST[category] || 0
    const rate = override !== '' ? parseFloat(override) / 100 : base + adj
    const tax = amt * rate
    setCalc({ rate: rate * 100, tax, total: amt + tax, note: override !== '' ? `Using your manual override of ${override}%.` : `State base ${(base * 100).toFixed(2)}% + category adjustment ${(adj * 100).toFixed(2)}%.` })
  }

  return (
    <ToolShell>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-bold text-text">Sale details</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label="State">
              <select value={state} onChange={(e) => setState(e.target.value)} className="input">
                {Object.entries(STATE_RATES).map(([abbr, v]) => <option key={abbr} value={abbr}>{abbr} · {v.name}</option>)}
              </select>
            </Field>
            <Field label="Category">
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="input">{Object.keys(CATEGORY_ADJUST).map((c) => <option key={c}>{c}</option>)}</select>
            </Field>
          </div>
          <Field label="Taxable amount"><input value={amount} onChange={(e) => setAmount(e.target.value)} className="input" inputMode="decimal" /></Field>
          <Field label="Manual rate override % (optional)"><input value={override} onChange={(e) => setOverride(e.target.value)} placeholder="e.g. 8.5" className="input" inputMode="decimal" /></Field>
          <button onClick={compute} className="btn btn-primary mt-4 w-full">Calculate sales tax</button>
        </Card>
        <div className="space-y-4">
          {calc && (
            <ResultCard title="Breakdown">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div><p className="text-xs uppercase tracking-wide text-muted">Rate</p><p className="text-xl font-extrabold text-primary-bright">{calc.rate.toFixed(2)}%</p></div>
                <div><p className="text-xs uppercase tracking-wide text-muted">Tax</p><p className="text-xl font-extrabold text-accent-bright">{formatMoney(calc.tax)}</p></div>
                <div><p className="text-xs uppercase tracking-wide text-muted">Total</p><p className="text-xl font-extrabold text-text">{formatMoney(calc.total)}</p></div>
              </div>
              <p className="mt-3 rounded-sm bg-white/[0.03] px-3 py-2 text-xs text-muted">{calc.note}</p>
            </ResultCard>
          )}
          <Card>
            <h3 className="mb-2 text-sm font-bold text-text">Not legal or tax advice</h3>
            <p className="text-xs leading-relaxed text-muted">Sales tax varies by jurisdiction and product type. Use this calculator as an estimate and confirm rates with your state revenue department.</p>
          </Card>
        </div>
      </div>
    </ToolShell>
  )
}

// ---------- 15. Client Retainer Calculator ----------
export function ToolRetainer() {
  const [retainer, setRetainer] = useState('2500')
  const [hours, setHours] = useState('20')
  const [rate, setRate] = useState('150')
  const [months, setMonths] = useState('6')
  const [result, setResult] = useState<Record<string, number> | null>(null)

  const compute = () => {
    const r = parseFloat(retainer) || 0
    const h = parseFloat(hours) || 0
    const hr = parseFloat(rate) || 0
    const m = parseFloat(months) || 1
    const includedValue = h * hr
    const overage = r > includedValue ? 0 : includedValue - r
    const effectiveRate = h > 0 ? r / h : 0
    const remaining = r - Math.min(r, includedValue)
    const projected = r * m
    setResult({ retainer: r, includedValue, overage, effectiveRate, remaining, projected, months: m })
  }

  return (
    <ToolShell>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-bold text-text">Retainer setup</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Monthly retainer"><input value={retainer} onChange={(e) => setRetainer(e.target.value)} className="input" inputMode="decimal" /></Field>
            <Field label="Included hours"><input value={hours} onChange={(e) => setHours(e.target.value)} className="input" inputMode="decimal" /></Field>
            <Field label="Your hourly rate"><input value={rate} onChange={(e) => setRate(e.target.value)} className="input" inputMode="decimal" /></Field>
            <Field label="Projection months"><input value={months} onChange={(e) => setMonths(e.target.value)} className="input" inputMode="decimal" /></Field>
          </div>
          <button onClick={compute} className="btn btn-primary mt-4 w-full">Calculate</button>
        </Card>
        <div className="space-y-4">
          {result && (
            <ResultCard title="Retainer analysis">
              <div className="grid grid-cols-2 gap-4">
                {[
                  ['Included hours value', formatMoney(result.includedValue), ''],
                  ['Effective rate / hr', formatMoney(result.effectiveRate), 'text-accent-bright'],
                  ['Overage (bill extra)', formatMoney(result.overage), result.overage > 0 ? 'text-warning' : 'text-success'],
                  ['Remaining balance', formatMoney(result.remaining), 'text-muted'],
                ].map(([k, v, tone]) => (
                  <div key={k}><p className="text-xs uppercase tracking-wide text-muted">{k}</p><p className={clsx('text-lg font-extrabold text-text', tone)}>{v}</p></div>
                ))}
              </div>
              <div className="mt-4 border-t border-white/10 pt-3">
                <p className="text-xs text-muted">Projected revenue over {result.months} months</p>
                <p className="text-2xl font-extrabold text-gradient">{formatMoney(result.projected)}</p>
              </div>
            </ResultCard>
          )}
          <Card>
            <h3 className="mb-2 text-sm font-bold text-text">What this tells you</h3>
            <p className="text-xs leading-relaxed text-muted">If the effective rate falls below your target, raise the retainer or reduce included hours. Overage beyond included hours should be billed at your hourly rate.</p>
          </Card>
        </div>
      </div>
    </ToolShell>
  )
}
