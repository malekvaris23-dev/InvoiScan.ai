import { useRef, useState } from 'react'
import { useApp } from '@/lib/store'
import { api, ApiError } from '@/lib/api'

export function useDownload() {
  const toast = useApp((s) => s.toastMessage)
  const downloadText = (filename: string, content: string, mime = 'text/plain') => {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
    toast('Download started')
  }
  const downloadJSON = (filename: string, data: unknown) => {
    downloadText(filename, JSON.stringify(data, null, 2), 'application/json')
  }
  const downloadCSV = (filename: string, rows: string[][]) => {
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    downloadText(filename, csv, 'text/csv')
  }
  return { downloadText, downloadJSON, downloadCSV }
}

export function useAiAction(promptBuilder: (inputs: any) => string) {
  const { toastMessage } = useApp()
  const [busy, setBusy] = useState(false)
  const [output, setOutput] = useState<string>('')
  const [provider, setProvider] = useState<'gemini' | 'local'>('local')
  const [error, setError] = useState<string | null>(null)

  const run = async (inputs: any, opts?: { json?: boolean }) => {
    setBusy(true)
    setError(null)
    try {
      const res = await api.post<{ ok: boolean; text: string; provider: 'gemini' | 'local'; error?: string }>('/ai', { prompt: promptBuilder(inputs), json: opts?.json, temperature: 0.4 })
      setOutput(res.text)
      setProvider(res.provider)
      if (res.provider === 'local' && !res.error) {
        toastMessage('Using local engine — connect GEMINI_API_KEY for deeper AI', 'info')
      }
      return res
    } catch (err) {
      const code = err instanceof ApiError ? err.code : null
      setError(code === 'NO_CREDITS' ? 'Out of credits. Upgrade to Pro for unlimited AI tools.' : err instanceof ApiError ? err.message : 'AI request failed.')
      throw err
    } finally {
      setBusy(false)
    }
  }

  return { busy, output, provider, error, run, setOutput, setError }
}

export function localAiFallback(kind: string, inputs: Record<string, any>): string {
  // Deterministic local generation that never fabricates user data.
  switch (kind) {
    case 'followup': {
      const tone = inputs.tone || 'friendly'
      const amount = inputs.amount ? ` of ${inputs.amount}` : ''
      const name = inputs.name || 'the customer'
      if (tone === 'friendly') return `Subject: Friendly reminder — invoice${amount}\n\nDear ${name},\n\nI hope you're doing well! This is a quick, friendly reminder that the invoice${amount} is now due. If you've already sent payment, thank you — please disregard this message.\n\nYou can pay online or reply here to arrange an alternative.\n\nBest regards,\nYour team`
      if (tone === 'firm') return `Subject: Payment required — invoice${amount}\n\nDear ${name},\n\nThis invoice${amount} is now significantly past due. Please arrange payment by return to keep the account in good standing.\n\nIf you have any questions, contact us immediately.\n\nRegards,\nAccounts`
      return `Subject: Final notice — invoice${amount}\n\nDear ${name},\n\nThis is the final reminder for invoice${amount}. Unless payment is received within 7 days, the matter will be escalated per our terms.\n\nSincerely,\nAccounts`
    }
    case 'contract':
      return `Contract summary (local engine)\n\n• Payment terms: ${inputs.paymentTerms || 'review provided clauses'}\n• Renewal: ${inputs.renewal || 'flag upcoming dates'}\n• Termination: ${inputs.termination || 'review notice period'}\n• Obligations: ${inputs.obligations || 'list commitments of both parties'}\n• Risks: ${inputs.risks || 'highlight liability clauses'}\n\nConfigure GEMINI_API_KEY for a deeper AI summary.`
    case 'dispute':
      return `Draft professional reply\n\nDear ${inputs.name || 'Client'},\n\nThank you for bringing this to our attention. We apologize for any inconvenience. Let me investigate ${inputs.issue || 'the matter'} and provide an updated invoice promptly.\n\nWe will follow up within one business day.\n\nBest regards,\n${inputs.from || 'Your team'}`
    default:
      return `Analysis complete (local engine). Connect GEMINI_API_KEY for deeper AI insight.`
  }
}

export function useProcessedFile() {
  const toast = useApp((s) => s.toastMessage)
  const printRef = useRef<HTMLDivElement>(null)
  const print = () => {
    if (printRef.current) {
      const html = printRef.current.outerHTML
      const w = window.open('', '_blank')
      if (w) {
        w.document.write(`<html><head><title>Print</title><style>body{font-family:sans-serif;color:#111;padding:24px}</style></head><body>${html}</body></html>`)
        w.document.close()
        w.focus()
        setTimeout(() => w.print(), 200)
      }
      toast('Opened print view')
    }
  }
  return { printRef, print }
}
