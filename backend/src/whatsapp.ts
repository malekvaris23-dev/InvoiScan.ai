import { nanoid } from 'nanoid'

export interface WhatsAppState {
  configured: boolean
  connected: boolean
  number?: string
  provider: 'meta' | 'none'
  updatedAt?: number
}

export function whatsAppState(): WhatsAppState {
  const hasCreds = Boolean(process.env.WHATSAPP_API_KEY && process.env.WHATSAPP_PHONE_NUMBER_ID)
  return {
    configured: hasCreds,
    connected: hasCreds,
    provider: hasCreds ? 'meta' : 'none',
  }
}

export interface WhatsAppNotification {
  to: string
  body: string
}

// Never fabricate delivery: if credentials are missing we return a clear setup-needed result.
export async function sendWhatsApp(msg: WhatsAppNotification): Promise<{ ok: boolean; delivered: boolean; provider: string; id?: string; error?: string }> {
  if (!process.env.WHATSAPP_API_KEY || !process.env.WHATSAPP_PHONE_NUMBER_ID) {
    return { ok: false, delivered: false, provider: 'none', error: 'WHATSAPP_API_KEY / WHATSAPP_PHONE_NUMBER_ID not configured' }
  }
  try {
    const res = await fetch(
      `https://graph.facebook.com/v19.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: msg.to,
          type: 'text',
          text: { body: msg.body.slice(0, 4096) },
        }),
      }
    )
    if (!res.ok) {
      const body = await res.text().catch(() => '')
      throw new Error(`WhatsApp ${res.status}: ${body.slice(0, 200)}`)
    }
    const data = (await res.json()) as { messages?: Array<{ id?: string }> }
    return { ok: true, delivered: true, provider: 'meta', id: data.messages?.[0]?.id }
  } catch (err) {
    console.error('[whatsapp] failed:', (err as Error).message)
    return { ok: false, delivered: false, provider: 'meta', error: (err as Error).message }
  }
}

export function whatsAppSetupLink(): string {
  return `https://developers.facebook.com/docs/whatsapp/cloud-api/get-started`
}

export function verificationNonce(): string {
  return `iv_${nanoid(10)}`
}
