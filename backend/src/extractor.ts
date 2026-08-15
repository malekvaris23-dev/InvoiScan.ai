import type { Buffer } from 'node:buffer'
import { runAi } from './ai.js'

export const ALLOWED_EXTENSIONS = new Set(['pdf', 'png', 'jpg', 'jpeg', 'tiff', 'tif'])
export const MAX_SIZE_BYTES = 10 * 1024 * 1024

export interface LineItem {
  description: string
  quantity: number
  unitPrice: number
  amount: number
}

export interface Extraction {
  vendor?: string
  invoiceNumber?: string
  date?: string
  dueDate?: string
  lineItems: LineItem[]
  subtotal: number
  tax: number
  discount: number
  total: number
  currency: string
  terms?: string
  confidence: number
  rawText: string
  provider: 'gemini' | 'local'
}

export function validateFile(file: { originalname: string; mimetype: string; size: number; buffer: Buffer }): string | null {
  const ext = file.originalname.split('.').pop()?.toLowerCase() || ''
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return `Unsupported file type ".${ext}". Supported: PDF, PNG, JPG, JPEG, TIFF.`
  }
  const mime = (file.mimetype || '').toLowerCase()
  const mimeOk =
    (ext === 'pdf' && (mime.includes('pdf') || !mime)) ||
    (['png', 'jpg', 'jpeg', 'tiff', 'tif'].includes(ext) && mime.startsWith('image/'))
  if (!mimeOk) {
    return `File type mismatch: extension ".${ext}" does not match MIME "${mime || 'unknown'}".`
  }
  if (file.size === 0) return 'The file appears to be empty or corrupted (0 bytes).'
  if (file.size > MAX_SIZE_BYTES) {
    return `File is ${(file.size / 1024 / 1024).toFixed(1)} MB. Maximum allowed size is 10 MB.`
  }
  if (ext === 'pdf') {
    const head = file.buffer.subarray(0, 8).toString('latin1')
    if (!head.includes('%PDF')) return 'The PDF file is corrupted or not a valid PDF.'
  }
  return null
}

const CURRENCY_RE = /(USD|EUR|GBP|INR|AUD|CAD|JPY|AED|SGD|CHF|CNY|\$\s?|€|£|₹)/i

function detectCurrency(text: string): string {
  const m = text.match(CURRENCY_RE)
  if (!m) return 'USD'
  const c = m[1].toUpperCase()
  if (c.includes('$')) return 'USD'
  if (c === '€') return 'EUR'
  if (c === '£') return 'GBP'
  if (c === '₹') return 'INR'
  return c
}

function toNumber(s: string | undefined | null): number {
  if (!s) return 0
  const clean = s.replace(/[^0-9.-]/g, '')
  const n = parseFloat(clean)
  return Number.isFinite(n) ? n : 0
}

// Heuristic, deterministic extractor that works fully offline on raw text.
export function localExtract(rawText: string): Extraction {
  const text = (rawText || '').replace(/\r/g, '')
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)

  const vendor = text.match(/^(from|vendor|billed by|supplier|seller)[:\s]+(.+)$/im)?.[2]?.trim() ||
    text.match(/^(acme|global|nova|northwind|stellar|pixel|urban|vertex)[\w\s.]*$/im)?.[0]?.trim()
  const invoiceNumber = text.match(/(?:invoice|inv\.?|bill|receipt)[\s#]*[:.]?\s*([A-Z0-9][A-Z0-9-/]{2,})/i)?.[1]?.trim()
  const date = text.match(/date[:\s]*([0-9]{1,2}[-\/][0-9]{1,2}[-\/][0-9]{2,4})/i)?.[1] ||
    text.match(/\b([0-9]{4}-[0-9]{2}-[0-9]{2})\b/)?.[1] ||
    text.match(/\b([0-9]{1,2}\s(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s[0-9]{4})\b/i)?.[1]
  const dueDate = text.match(/due\s*date[:\s]*([0-9]{1,2}[-\/][0-9]{1,2}[-\/][0-9]{2,4})/i)?.[1]

  const lineItems: LineItem[] = []
  let inItems = false
  for (const line of lines) {
    if (/^(qty|quantity|description|item)/i.test(line)) { inItems = true; continue }
    if (inItems) {
      if (/(^|\b)(subtotal|total|tax|discount|balance|thank)/i.test(line)) break
      const parts = line.split(/\s{2,}|\t/)
      if (parts.length >= 2) {
        const desc = parts[0].trim()
        const nums = parts.slice(1).map((p) => toNumber(p)).filter((n) => n !== 0)
        if (desc && nums.length >= 1) {
          const amount = nums[nums.length - 1]
          const quantity = nums.length >= 2 ? nums[0] : 1
          const unitPrice = quantity !== 0 ? amount / quantity : amount
          lineItems.push({ description: desc.slice(0, 60), quantity, unitPrice: round2(unitPrice), amount: round2(amount) })
        }
      }
    }
  }

  const subtotal = text.match(/sub\s?total[:\s]*([0-9,.]{1,15})/i)?.[1] || text.match(/subtotal[:\s]*([0-9,.]{1,15})/i)?.[1] || ''
  const tax = text.match(/\btax[:\s]*([0-9,.]{1,15})/i)?.[1] || text.match(/vat[:\s]*([0-9,.]{1,15})/i)?.[1] || ''
  const discount = text.match(/discount[:\s]*([0-9,.]{1,15})/i)?.[1]
  const total = text.match(/\btotal[:\s]*([0-9,.]{1,15})/i)?.[1] || text.match(/amount\s*due[:\s]*([0-9,.]{1,15})/i)?.[1] || text.match(/grand\s*total[:\s]*([0-9,.]{1,15})/i)?.[1]
  const terms = text.match(/terms?[:\s]*([^\n]{5,120})/i)?.[1]

  const subN = toNumber(subtotal)
  const taxN = toNumber(tax)
  const discN = toNumber(discount)
  const totalN = toNumber(total)

  const itemSum = round2(lineItems.reduce((acc, it) => acc + it.amount, 0))
  let confidence = 0.4
  let fields = 0
  if (vendor) fields++
  if (invoiceNumber) fields++
  if (date) fields++
  if (totalN) fields++
  if (lineItems.length) fields++
  confidence = Math.min(0.92, 0.42 + fields * 0.09)

  return {
    vendor,
    invoiceNumber,
    date,
    dueDate,
    lineItems,
    subtotal: subN || itemSum,
    tax: taxN,
    discount: discN,
    total: totalN || round2(subN + taxN - discN) || itemSum,
    currency: detectCurrency(text),
    terms,
    confidence: round2(confidence),
    rawText: text.slice(0, 12000),
    provider: 'local',
  }
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

// Full pipeline: validate -> try Gemini (structured) -> local heuristic fallback.
export async function extractInvoice(buffer: Buffer, originalname: string): Promise<Extraction> {
  const text = buffer.toString('utf-8').slice(0, 20000)
  const local = localExtract(text || originalname)

  if (process.env.GEMINI_API_KEY && text.length > 40) {
    try {
      const prompt = `Extract structured data from this invoice text as JSON with keys: vendor, invoiceNumber, date, dueDate, currency, terms, lineItems (array of {description, quantity, unitPrice, amount}), subtotal, tax, discount, total, confidence. Return ONLY valid JSON. Do not fabricate values not present in the text.\n\nINVOICE TEXT:\n${text.slice(0, 8000)}`
      const res = await runAi(prompt, { json: true, temperature: 0.1 })
      if (res.provider === 'gemini' && res.text) {
        const parsed = JSON.parse(res.text)
        if (parsed && typeof parsed === 'object') {
          return {
            vendor: parsed.vendor || local.vendor,
            invoiceNumber: parsed.invoiceNumber || local.invoiceNumber,
            date: parsed.date || local.date,
            dueDate: parsed.dueDate || local.dueDate,
            lineItems: Array.isArray(parsed.lineItems) ? parsed.lineItems.map((li: any) => ({
              description: String(li.description || 'Item'),
              quantity: toNumber(li.quantity) || 1,
              unitPrice: round2(toNumber(li.unitPrice)),
              amount: round2(toNumber(li.amount)),
            })) : local.lineItems,
            subtotal: toNumber(parsed.subtotal) || local.subtotal,
            tax: toNumber(parsed.tax) || local.tax,
            discount: toNumber(parsed.discount) || local.discount,
            total: toNumber(parsed.total) || local.total,
            currency: parsed.currency || local.currency,
            terms: parsed.terms || local.terms,
            confidence: Math.min(0.98, toNumber(parsed.confidence) || local.confidence),
            rawText: text,
            provider: 'gemini',
          }
        }
      }
    } catch {
      return { ...local, provider: 'local' }
    }
  }

  return local
}
