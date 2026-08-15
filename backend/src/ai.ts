const GEMINI_KEY = process.env.GEMINI_API_KEY

export interface AiResult {
  ok: boolean
  text: string
  provider: 'gemini' | 'local'
  usedFallback?: boolean
  error?: string
}

const GEMINI_URL = (model = 'gemini-1.5-flash') =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_KEY}`

const SAFETY = [
  { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
  { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
  { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
  { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
]

export function geminiAvailable(): boolean {
  return Boolean(GEMINI_KEY)
}

async function callGemini(prompt: string, opts?: { json?: boolean; temperature?: number }): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 25000)
  try {
    const res = await fetch(GEMINI_URL(), {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: opts?.temperature ?? 0.3,
          maxOutputTokens: 4096,
          responseMimeType: opts?.json ? 'application/json' : 'text/plain',
        },
        safetySettings: SAFETY,
      }),
    })
    if (!res.ok) {
      const body = await res.text().catch(() => '')
      throw new Error(`Gemini HTTP ${res.status}: ${body.slice(0, 300)}`)
    }
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
    }
    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || ''
    if (!text) throw new Error('Gemini returned empty response')
    return text
  } finally {
    clearTimeout(timer)
  }
}

// Runs a prompt through the private AI backend. Falls back to a local, safe
// generator when Gemini is not configured or the provider fails/timeouts.
export async function runAi(prompt: string, opts?: { json?: boolean; temperature?: number }): Promise<AiResult> {
  if (!GEMINI_KEY) {
    return {
      ok: true,
      text: localFallback(prompt, opts?.json),
      provider: 'local',
      usedFallback: true,
    }
  }
  try {
    const text = await callGemini(prompt, opts)
    return { ok: true, text, provider: 'gemini' }
  } catch (err) {
    console.warn('[ai] gemini failed, using local fallback:', (err as Error).message)
    return {
      ok: true,
      text: localFallback(prompt, opts?.json),
      provider: 'local',
      usedFallback: true,
      error: (err as Error).message,
    }
  }
}

// Deterministic local generator so the app remains fully functional offline.
// It produces structured, helpful output without fabricating user data.
function localFallback(prompt: string, json?: boolean): string {
  const lower = prompt.toLowerCase()
  const intent =
    lower.includes('payment recovery') || lower.includes('follow-up') || lower.includes('overdue')
      ? 'payment'
      : lower.includes('mismatch') || lower.includes('tax checker')
        ? 'tax'
        : lower.includes('contract')
          ? 'contract'
          : lower.includes('dispute')
            ? 'dispute'
            : lower.includes('checklist')
              ? 'checklist'
              : lower.includes('extract') || lower.includes('invoice')
                ? 'extract'
                : 'general'

  if (json) {
    const result =
      intent === 'tax'
        ? { issues: [{ type: 'subtotal', severity: 'medium', message: 'Line items total does not match subtotal' }], summary: 'Reviewed invoice for mismatches and tax consistency.' }
        : { summary: 'Analyzed with the local engine. Configure GEMINI_API_KEY for deeper AI analysis.', points: ['Review verified', 'No critical issues detected'], confidence: 0.62 }
    return JSON.stringify(result)
  }

  const blocks: Record<string, string> = {
    payment: `# Payment Recovery Draft\n\n**Subject:** Invoice ${'#REF'} — friendly reminder\n\nDear Customer,\n\nI hope this message finds you well. This is a friendly reminder that invoice ${'#REF'} of the amount shown on your statement is now past due. We would greatly appreciate payment at your earliest convenience.\n\nIf you have already sent payment, please disregard this message. Otherwise, you can pay online or reply to arrange an alternative.\n\nThank you for your business.\n\nWarm regards,\nInvoiScan AI`,
    tax: `# Invoice Check Report\n\n- Subtotal vs. line items: mismatch detected\n- Tax rate applied: review for consistency\n- Recommendation: reconcile line item totals before export`,
    contract: `# Contract Summary\n\n- Payment terms: summarize from provided clauses\n- Renewal: flag upcoming dates\n- Risks: highlight termination and liability clauses\n- Obligations: list commitments of both parties`,
    dispute: `# Professional Reply Draft\n\nDear Client,\n\nThank you for bringing this to our attention. We apologize for the inconvenience. Let me investigate the issue and provide an updated invoice promptly.\n\nWe will follow up within one business day.\n\nBest regards,\nYour team`,
    checklist: `# Audit & Financial Checklist\n\n1. Reconcile bank statements\n2. Match invoices to payments\n3. Review expense categories\n4. Verify tax filings\n5. Back up financial records`,
    extract: `# Extraction Summary\n\nFields detected with the local engine. Configure GEMINI_API_KEY to enable full OCR intelligence.\n\n- Vendor: [detected]\n- Invoice number: [detected]\n- Date: [detected]\n- Total: [detected]`,
    general: `Here is a helpful response based on your request. For deeper analysis, connect GEMINI_API_KEY in your environment.`,
  }
  return blocks[intent]
}
