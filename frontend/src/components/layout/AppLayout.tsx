import { useState, useEffect } from 'react'
import { NavLink, useNavigate, Link, Outlet } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, UploadCloud, FileText, BarChart3, Wrench, Trophy, Settings,
  Menu, X, LogOut, Command, Sparkles, ChevronRight,
} from 'lucide-react'
import { clsx } from 'clsx'
import { useApp } from '@/lib/store'
import { api } from '@/lib/api'
import { Wordmark, Avatar, Badge } from '@/components/ui'
import { planLabel } from '@/lib/format'

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/upload', label: 'Upload & OCR', icon: UploadCloud },
  { to: '/invoices', label: 'Invoices', icon: FileText },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/tools', label: 'Tools', icon: Wrench },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/settings', label: 'Settings', icon: Settings },
]

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user, setUser, toastMessage, setPaletteOpen, setCopilotOpen } = useApp()
  const navigate = useNavigate()

  const logout = async () => {
    await api.post('/auth/logout').catch(() => {})
    localStorage.removeItem('iv_token')
    setUser(null)
    toastMessage('Signed out. See you soon!', 'info')
    navigate('/')
  }

  const remaining = user?.credits.remaining
  const isUnlimited = remaining === 'Unlimited' || remaining === Infinity || (typeof remaining === 'number' && !Number.isFinite(remaining))

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 py-5">
        <Link to="/dashboard" className="transition-opacity hover:opacity-90">
          <Wordmark />
        </Link>
        <button onClick={onNavigate} className="rounded-md p-1.5 text-muted transition-colors hover:bg-white/10 lg:hidden" aria-label="Close menu">
          <X size={18} />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3" aria-label="Primary">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              clsx(
                'group flex items-center gap-3 rounded-sm px-3.5 py-2.5 text-sm font-medium transition-all duration-200',
                isActive
                  ? 'bg-brand-gradient text-white shadow-glow'
                  : 'text-muted hover:bg-white/[0.06] hover:text-text'
              )
            }
          >
            {({ isActive }) => (
              <>
                <item.icon size={18} className={clsx(isActive ? 'text-white' : 'text-muted group-hover:text-accent-bright')} />
                <span className="flex-1">{item.label}</span>
                {isActive && <ChevronRight size={14} className="text-white/70" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-2 px-3 pb-3">
        <button
          onClick={() => { setPaletteOpen(true); onNavigate?.() }}
          className="flex w-full items-center gap-2.5 rounded-sm border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-muted transition-colors hover:border-primary/40 hover:text-text"
        >
          <Command size={15} />
          <span className="flex-1 text-left">Quick actions</span>
          <span className="kbd">Ctrl K</span>
        </button>
        <button
          onClick={() => { setCopilotOpen(true); onNavigate?.() }}
          className="flex w-full items-center gap-2.5 rounded-sm border border-accent/20 bg-accent/[0.06] px-3 py-2 text-sm text-accent-bright transition-colors hover:border-accent/40"
        >
          <Sparkles size={15} />
          <span className="flex-1 text-left">AI Copilot</span>
        </button>
      </div>

      <div className="border-t border-white/[0.06] p-4">
        <div className="mb-3 flex items-center justify-between">
          <Badge tone={user?.plan === 'free' ? 'muted' : 'primary'}>{planLabel(user?.plan || 'free')}</Badge>
          {user && user.plan === 'free' && (
            <Link to="/settings/billing" className="text-xs font-semibold text-accent-bright hover:underline">Upgrade</Link>
          )}
        </div>
        {user && (
          <div className="mb-3">
            {isUnlimited ? (
              <p className="text-xs text-success">Unlimited credits on {planLabel(user.plan)}</p>
            ) : (
              <div>
                <p className="mb-1.5 text-xs text-muted">
                  <span className="font-semibold text-text">{user.credits.remaining}</span> of {user.credits.limit} credits left
                </p>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className="h-full rounded-full bg-brand-gradient transition-all duration-500"
                    style={{ width: `${Math.min(100, (user.credits.used / user.credits.limit) * 100)}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}
        <div className="flex items-center gap-3">
          <Avatar name={user?.name || '?'} size={34} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-text">{user?.name}</p>
            <p className="truncate text-xs text-muted">{user?.email}</p>
          </div>
          <button onClick={logout} className="rounded-md p-2 text-muted transition-colors hover:bg-danger/15 hover:text-danger" aria-label="Sign out">
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { user, setPaletteOpen } = useApp()
  const navigate = useNavigate()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setPaletteOpen])

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[264px] shrink-0 border-r border-white/[0.06] bg-ink-panel/60 backdrop-blur-xl lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm lg:hidden"
              onClick={() => setMobileOpen(false)}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 w-[280px] bg-ink-panel border-r border-white/10 lg:hidden"
              initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            >
              <SidebarContent onNavigate={() => setMobileOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/[0.06] bg-ink-bg/80 px-4 py-3 backdrop-blur-xl lg:hidden">
          <button onClick={() => setMobileOpen(true)} className="rounded-md p-2 text-muted transition-colors hover:bg-white/10" aria-label="Open menu">
            <Menu size={20} />
          </button>
          <Link to="/dashboard"><Wordmark /></Link>
          <button onClick={() => navigate('/upload')} className="btn btn-primary !px-3 !py-2 text-xs">
            <UploadCloud size={15} /> Upload
          </button>
        </header>

        {/* Desktop top bar (minimal) */}
        <header className="sticky top-0 z-40 hidden items-center justify-between border-b border-white/[0.06] bg-ink-bg/70 px-8 py-3 backdrop-blur-xl lg:flex">
          <p className="text-sm text-muted">
            Welcome back, <span className="font-semibold text-text">{user?.name}</span>
          </p>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted">v2.0</span>
            <button onClick={() => navigate('/upload')} className="btn btn-primary !py-2 text-xs">
              <UploadCloud size={15} /> New Invoice
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-10"><Outlet /></main>
      </div>
    </div>
  )
}
