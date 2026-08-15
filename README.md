# InvoiScan.ai

Premium AI invoicing SaaS for small businesses — OCR invoice extraction, 20 tools, analytics, billing, and an AI copilot in a dark glassmorphism UI.

## Stack

- **Frontend**: React 18 + TypeScript + Vite + Tailwind + Framer Motion + Recharts
- **Backend**: Node/Express + TypeScript (self-contained JSON store; Supabase-compatible hooks)
- **Auth**: Email/password + Google OAuth hook, server-side validation, no guests, disposable-domain blocking
- **AI**: Google Gemini via private backend proxy with a deterministic local fallback engine
- **Billing**: Stripe checkout + verified webhooks (sandbox mode when unconfigured), 4 plans
- **Email**: Resend via private backend (local queue fallback)
- **WhatsApp**: Meta Cloud API integration with honest setup states

## Getting started

```bash
# Start both backend (:3001) and frontend (:5173)
./start.sh
```

The Vite dev server proxies `/api/*` to `http://localhost:3001`.

## Environment

Copy `.env.example` to `backend/.env` and fill in optional keys:

| Var | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Real OCR + AI answers (falls back to local engine) |
| `STRIPE_SECRET_KEY` | Real checkout (sandbox mode otherwise) |
| `STRIPE_WEBHOOK_SECRET` | Verified webhook signatures |
| `RESEND_API_KEY` | Transactional email (local queue otherwise) |
| `WHATSAPP_API_KEY` / `WHATSAPP_PHONE_NUMBER_ID` | WhatsApp notifications |
| `SUPABASE_URL` / `ANON` / `SERVICE_ROLE` | Optional Supabase-backed auth |
| `SESSION_SECRET` | HMAC signing for sessions |

Secrets are only ever read server-side and never exposed to the browser or committed.

## The 20 tools

- **AI Intelligence**: AI Invoice & Receipt Extractor · Small Business AI Copilot · Invoice Mismatch & Tax Checker · AI Payment Recovery & Follow-up Writer · Vendor Contract Summarizer
- **Invoice Operations**: Smart Invoice Studio · Bulk CSV Invoice Manager · Invoice QR Payment Generator · Digital Signature Studio · Print-Ready Packing Slip Generator
- **Finance & Analytics**: Expense Intelligence & P&L Dashboard · Profit Margin & Markup Calculator · Multi-Currency Invoice Converter · Dynamic US Sales Tax Calculator · Client Retainer Calculator
- **Business Operations**: Cash Flow Predictor · Late Fee & Interest Calculator · Client Dispute & Vendor Issue Resolver · Audit/Financial Checklist Generator · PDF & Document Utility Suite

## Credits

Free accounts get **3 credits per month**, enforced server-side. Local math tools are credit-free. At zero credits the UI shows a "Pro Subscription Required" upgrade state — the frontend never trusts client-side counters.

## Plans

| Plan | Price | Access |
| --- | --- | --- |
| Free | $0 | 3 monthly uses, watermark |
| Day Pass | $3.99 | 24h unlimited, no watermark |
| 14-Day | $19.99 (was $33.30) | 40% off, 14 days, all tools + branding + bulk CSV |
| Monthly Pro | $32.99/mo (was $54.99) | Unlimited, auto-renew, zero watermark, P&L |

## Scripts

```bash
npm run dev        # run both servers
npm run build      # production build (frontend)
npm run typecheck  # typecheck both workspaces
npm run lint       # frontend typecheck (no separate linter configured)
```

## Security notes

- Auth, uploads, AI, billing and notifications all flow through the private backend.
- Files are validated for extension, MIME, size (10 MB) and PDF corruption server-side.
- Auth and AI endpoints are rate-limited; sessions expire after 30 days.
- Secrets are never committed; `.env.example` only.
