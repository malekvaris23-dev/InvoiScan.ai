export type Plan = 'free' | 'daypass' | '14day' | 'monthly'
export type InvoiceStatus = 'Draft' | 'Processing' | 'Processed' | 'Paid' | 'Pending' | 'Overdue' | 'Failed'

export interface Credits {
  used: number
  remaining: number | 'Unlimited'
  limit: number
  resetsAt: number
}

export interface BusinessInfo {
  name?: string
  logo?: string
  address?: string
  taxId?: string
  currency?: string
  timezone?: string
  invoicePrefix?: string
  paymentTerms?: string
}

export interface User {
  id: string
  email: string
  name: string
  provider: string
  createdAt: number
  plan: Plan
  planExpiresAt?: number
  planStartedAt?: number
  planRenews?: boolean
  processedInvoices: number
  business: BusinessInfo
  whatsapp: { connected: boolean; number?: string; updatedAt?: number }
  settings?: { notifications?: { email?: boolean; whatsapp?: boolean } }
  credits: Credits
}

export interface LineItem {
  description: string
  quantity: number
  unitPrice: number
  amount: number
}

export interface TimelineEntry {
  label: string
  at: number
  detail?: string
}

export interface Invoice {
  id: string
  userId: string
  fileName: string
  status: InvoiceStatus
  vendor?: string
  customer?: string
  invoiceNumber?: string
  date?: string
  dueDate?: string
  amount?: number
  tax?: number
  discount?: number
  currency?: string
  terms?: string
  lineItems?: LineItem[]
  confidence?: number
  extractedAt?: number
  data?: Record<string, unknown>
  timeline?: TimelineEntry[]
}

export interface ActivityItem {
  id: string
  type: string
  text: string
  at: number
  meta?: Record<string, unknown>
}

export interface PlanDef {
  id: Plan
  name: string
  price: number
  period: string
  originalPrice?: number
  discountPct?: number
  renews?: boolean
  description: string
  features: string[]
}

export interface MetaInfo {
  geminiConfigured: boolean
  stripeConfigured: boolean
  resendConfigured: boolean
  whatsapp: { configured: boolean; connected: boolean; provider: string }
  allowedExtensions: string[]
  maxSizeMB: number
  plans: PlanDef[]
  saleEndsAt: number
}

export interface LeaderboardEntry {
  rank: number
  name: string
  count: number
  id?: string
}

export type ToolCategory = 'AI Intelligence' | 'Invoice Operations' | 'Finance & Analytics' | 'Business Operations'

export type ToolMode = 'AI' | 'Local' | 'Premium'

export interface ToolDef {
  id: string
  slug: string
  name: string
  category: ToolCategory
  description: string
  benefit: string
  icon: string
  mode: ToolMode
  popular?: boolean
  upgrade?: boolean
}
