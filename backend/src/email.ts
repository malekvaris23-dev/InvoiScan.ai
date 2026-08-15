import { nanoid } from 'nanoid'

export interface EmailMessage {
  to: string
  subject: string
  html: string
}

const RESEND_KEY = process.env.RESEND_API_KEY
const FROM = process.env.RESEND_FROM || 'InvoiScan <no-reply@invoiscan.ai>'

export async function sendEmail(msg: EmailMessage): Promise<{ ok: boolean; provider: 'resend' | 'log'; id?: string; error?: string }> {
  if (!RESEND_KEY) {
    console.log('[email] RESEND_API_KEY not configured; queued locally:', msg.subject)
    return { ok: true, provider: 'log', id: `local_${nanoid(8)}` }
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM, to: msg.to, subject: msg.subject, html: msg.html }),
    })
    if (!res.ok) {
      const body = await res.text().catch(() => '')
      throw new Error(`Resend ${res.status}: ${body.slice(0, 200)}`)
    }
    const data = (await res.json()) as { id?: string }
    return { ok: true, provider: 'resend', id: data.id }
  } catch (err) {
    console.error('[email] failed:', (err as Error).message)
    return { ok: false, provider: 'resend', error: (err as Error).message }
  }
}
