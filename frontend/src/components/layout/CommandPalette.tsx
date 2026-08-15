import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, LayoutDashboard, UploadCloud, FileText, BarChart3, Wrench, Settings, Trophy, CornerDownLeft, FileSearch, Sparkles } from 'lucide-react'
import { useApp } from '@/lib/store'
import { TOOLS } from '@/lib/tools'

export function CommandPalette() {
  const { paletteOpen, setPaletteOpen } = useApp()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const commands = useMemo(() => {
    const base = [
      { label: 'Go to Dashboard', hint: 'dashboard', icon: LayoutDashboard, run: () => navigate('/dashboard') },
      { label: 'Upload & OCR', hint: 'upload', icon: UploadCloud, run: () => navigate('/upload') },
      { label: 'View Invoices', hint: 'invoices', icon: FileText, run: () => navigate('/invoices') },
      { label: 'Analytics', hint: 'analytics', icon: BarChart3, run: () => navigate('/analytics') },
      { label: 'All Tools', hint: 'tools', icon: Wrench, run: () => navigate('/tools') },
      { label: 'Leaderboard', hint: 'leaderboard', icon: Trophy, run: () => navigate('/leaderboard') },
      { label: 'Settings', hint: 'settings', icon: Settings, run: () => navigate('/settings') },
      ...TOOLS.map((t) => ({
        label: t.name,
        hint: `tool · ${t.category}`,
        icon: Sparkles,
        run: () => navigate(`/tools/${t.slug}`),
      })),
    ]
    const q = query.trim().toLowerCase()
    if (!q) return base
    return base.filter((c) => c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q))
  }, [query, navigate])

  useEffect(() => {
    setActive(0)
  }, [query, paletteOpen])

  useEffect(() => {
    if (!paletteOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, commands.length - 1)) }
      if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
      if (e.key === 'Enter' && commands[active]) { commands[active].run(); setPaletteOpen(false) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [paletteOpen, active, commands, setPaletteOpen])

  useEffect(() => {
    if (!paletteOpen) setQuery('')
  }, [paletteOpen])

  return (
    <AnimatePresence>
      {paletteOpen && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center p-4 pt-[12vh]">
          <motion.div
            className="modal-backdrop absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setPaletteOpen(false)}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          />
          <motion.div
            role="dialog" aria-modal="true" aria-label="Command palette"
            className="modal-pop glass relative w-full max-w-lg overflow-hidden rounded-md shadow-glass"
            initial={{ opacity: 0, y: 16, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.97 }}
          >
            <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
              <Search size={18} className="text-muted" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search pages and tools…"
                className="flex-1 bg-transparent text-sm text-text outline-none placeholder:text-muted"
                aria-label="Search"
              />
              <span className="kbd"><CornerDownLeft size={11} /> enter</span>
            </div>
            <div className="max-h-[50vh] overflow-y-auto p-2" role="listbox">
              {commands.length === 0 && (
                <p className="px-4 py-6 text-center text-sm text-muted">No results for “{query}”.</p>
              )}
              {commands.map((c, i) => (
                <button
                  key={c.label}
                  role="option"
                  aria-selected={i === active}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => { c.run(); setPaletteOpen(false) }}
                  className={`flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-left text-sm transition-colors ${i === active ? 'bg-brand-gradient text-white' : 'text-muted hover:bg-white/[0.06] hover:text-text'}`}
                >
                  <c.icon size={16} className={i === active ? 'text-white' : 'text-muted'} />
                  <span className="flex-1 font-medium">{c.label}</span>
                  <span className={`text-xs ${i === active ? 'text-white/70' : 'text-muted/70'}`}>{c.hint}</span>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-4 border-t border-white/10 px-4 py-2.5 text-[11px] text-muted">
              <span><span className="kbd">↑↓</span> navigate</span>
              <span><span className="kbd">↵</span> open</span>
              <span className="flex-1 text-right">InvoiScan Command</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
