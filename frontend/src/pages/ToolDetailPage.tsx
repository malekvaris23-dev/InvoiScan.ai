import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Sparkles, Clock, Star, Info, ShieldCheck, Cpu, Crown } from 'lucide-react'
import { clsx } from 'clsx'
import { toolBySlug, TOOLS } from '@/lib/tools'
import { toolIcon } from '@/components/tools/toolIcons'
import { TOOL_COMPONENTS } from '@/components/tools'
import { Badge } from '@/components/ui'
import { useApp } from '@/lib/store'

export interface ToolShellProps {
  hero?: ReactNode
  children: ReactNode
  footer?: ReactNode
}

export default function ToolDetailPage() {
  const { slug } = useParams()
  const tool = toolBySlug(slug || '')
  const Component = slug ? TOOL_COMPONENTS[slug] : undefined

  if (!tool) {
    return (
      <div className="mx-auto max-w-3xl py-20 text-center">
        <h1 className="text-xl font-bold text-text">Tool not found</h1>
        <Link to="/tools" className="btn btn-ghost mt-4">Browse all tools</Link>
      </div>
    )
  }

  if (!Component) {
    return (
      <ToolShell>
        <Card className="py-10 text-center">
          <p className="text-sm text-muted">This tool is still being assembled. Browse the other tools while it finishes.</p>
          <Link to="/tools" className="btn btn-primary mt-4">Browse all tools</Link>
        </Card>
      </ToolShell>
    )
  }

  return <Component />
}

export function ToolShell({ hero, children, footer }: ToolShellProps) {
  const { slug } = useParams()
  const { user, setCopilotOpen } = useApp()
  const navigate = useNavigate()
  const tool = toolBySlug(slug || '')

  useEffect(() => {
    if (tool) {
      try {
        const recents: string[] = JSON.parse(localStorage.getItem('iv_recents') || '[]')
        const next = [tool.id, ...recents.filter((r) => r !== tool.id)].slice(0, 8)
        localStorage.setItem('iv_recents', JSON.stringify(next))
      } catch { /* noop */ }
    }
  }, [tool])

  if (!tool) {
    return (
      <div className="mx-auto max-w-3xl py-20 text-center">
        <h1 className="text-xl font-bold text-text">Tool not found</h1>
        <Link to="/tools" className="btn btn-ghost mt-4">Browse all tools</Link>
      </div>
    )
  }

  const Icon = toolIcon(tool.icon)
  const remaining = user?.credits.remaining
  const noCredits = user?.plan === 'free' && typeof remaining === 'number' && remaining < 1

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Hero */}
      <div className="glass-card relative overflow-hidden rounded-md p-6 lg:p-8">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-primary/15 blur-3xl" aria-hidden="true" />
        <div className="absolute -bottom-14 right-24 h-36 w-36 rounded-full bg-accent/10 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-brand-gradient/20 text-primary-bright">
              <Icon size={26} />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="muted">{tool.category}</Badge>
                <Badge tone={tool.mode === 'AI' ? 'primary' : tool.mode === 'Premium' ? 'warning' : 'accent'}>
                  {tool.mode === 'AI' ? <Sparkles size={11} /> : tool.mode === 'Premium' ? <Crown size={11} /> : <Cpu size={11} />} {tool.mode === 'Local' ? 'Local · free' : tool.mode}
                </Badge>
                {tool.popular && <Badge tone="warning">Popular</Badge>}
              </div>
              <h1 className="mt-2 text-xl font-extrabold text-text lg:text-2xl">{tool.name}</h1>
              <p className="mt-1 max-w-2xl text-sm text-muted">{tool.description}</p>
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-accent-bright"><Info size={12} /> {tool.benefit}</p>
            </div>
          </div>
          <button onClick={() => navigate(-1)} className="btn btn-ghost !py-2 text-xs self-start"><ArrowLeft size={14} /> Back</button>
        </div>
        {noCredits && tool.mode !== 'Local' && (
          <div className="relative mt-4 flex items-center gap-3 rounded-sm border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
            <Crown size={16} /> You're out of free credits. <Link to="/settings/billing" className="font-bold underline">Upgrade for unlimited</Link>
          </div>
        )}
      </div>

      {hero && <div>{hero}</div>}
      {children}

      {footer && <div>{footer}</div>}

      {/* Quick related tools */}
      <div>
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-muted"><Clock size={14} /> More tools</div>
        <div className="flex flex-wrap gap-2">
          {TOOLS.filter((t) => t.id !== tool.id).slice(0, 6).map((t) => (
            <Link key={t.id} to={`/tools/${t.slug}`} className="chip">
              {t.name} <ArrowRight size={12} />
            </Link>
          ))}
        </div>
      </div>

      <div className="rounded-md border border-white/[0.06] bg-white/[0.02] px-5 py-4 text-xs text-muted">
        <p className="flex items-center gap-1.5"><ShieldCheck size={13} className="text-success" /> Your data stays private. AI requests go through InvoiScan's secure backend and credits are enforced server-side.</p>
      </div>
    </div>
  )
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx('glass-card rounded-md p-5', className)}>{children}</div>
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  )
}

export function ResultCard({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-md p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-bold text-text">{title}</h3>
        {action}
      </div>
      {children}
    </motion.div>
  )
}
