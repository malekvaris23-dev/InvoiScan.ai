import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, ArrowRight, Star, Clock, Flame, Grid3X3 } from 'lucide-react'
import { clsx } from 'clsx'
import { TOOLS, CATEGORIES, CATEGORY_DESCRIPTIONS } from '@/lib/tools'
import { toolIcon } from '@/components/tools/toolIcons'
import { Badge, Reveal } from '@/components/ui'
import type { ToolCategory } from '@/lib/types'

type SortKey = 'popular' | 'name' | 'ai' | 'local'

const SORTS: Array<{ key: SortKey; label: string }> = [
  { key: 'popular', label: 'Popular' },
  { key: 'name', label: 'Name' },
  { key: 'ai', label: 'AI first' },
  { key: 'local', label: 'Local first' },
]

export default function ToolsPage() {
  const [query, setQuery] = useState('')
  const [activeCat, setActiveCat] = useState<string>('All')
  const [sort, setSort] = useState<SortKey>('popular')
  const [favs, setFavs] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('iv_favs') || '[]') } catch { return [] }
  })
  const [recents, setRecents] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('iv_recents') || '[]') } catch { return [] }
  })

  const toggleFav = (id: string) => {
    const next = favs.includes(id) ? favs.filter((f) => f !== id) : [...favs, id]
    setFavs(next)
    localStorage.setItem('iv_favs', JSON.stringify(next))
  }

  const filtered = useMemo(() => {
    let list = TOOLS.filter((t) => {
      const q = query.trim().toLowerCase()
      const matchQ = !q || t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)
      const matchC = activeCat === 'All' || t.category === activeCat
      return matchQ && matchC
    })
    if (sort === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name))
    if (sort === 'ai') list = [...list].sort((a, b) => Number(b.mode === 'AI') - Number(a.mode === 'AI'))
    if (sort === 'local') list = [...list].sort((a, b) => Number(b.mode === 'Local') - Number(a.mode === 'Local'))
    if (sort === 'popular') list = [...list].sort((a, b) => Number(b.popular) - Number(a.popular))
    return list
  }, [query, activeCat, sort])

  const cats = ['All', ...CATEGORIES]

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-text">Tools</h1>
        <p className="mt-1 text-sm text-muted">{TOOLS.length} premium tools across 4 categories. Search, filter, and favorite the ones you use daily.</p>
      </div>

      {recents.length > 0 && (
        <div>
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-text"><Clock size={15} className="text-muted" /> Recently used</div>
          <div className="flex flex-wrap gap-2">
            {recents.slice(0, 6).map((id) => {
              const t = TOOLS.find((x) => x.id === id)
              if (!t) return null
              const Icon = toolIcon(t.icon)
              return (
                <Link key={id} to={`/tools/${t.slug}`} className="chip !py-2">
                  <Icon size={14} className="text-primary-bright" /> {t.name}
                </Link>
              )
            })}
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="sticky top-14 z-30 space-y-4 rounded-md glass bg-ink-bg/70 p-4 backdrop-blur-xl lg:top-[68px]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search 20 tools…" className="input !pl-10" aria-label="Search tools" />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto">
            {SORTS.map((s) => (
              <button key={s.key} onClick={() => setSort(s.key)} className={clsx('chip shrink-0', sort === s.key && '!border-primary/50 !text-text')}>{s.label}</button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <Grid3X3 size={15} className="shrink-0 text-muted" />
          {cats.map((c) => {
            const count = c === 'All' ? TOOLS.length : TOOLS.filter((t) => t.category === c).length
            return (
              <button key={c} onClick={() => setActiveCat(c)} className={clsx('chip shrink-0', activeCat === c && '!border-primary/50 !text-text')}>
                {c} <span className="text-muted/60">({count})</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Category sections */}
      <AnimatePresence>
        <div className="space-y-10">
          {(activeCat === 'All' ? CATEGORIES : [activeCat as ToolCategory]).map((cat) => {
            const tools = filtered.filter((t) => t.category === cat)
            if (!tools.length) return null
            return (
              <section key={cat}>
                <Reveal>
                  <div className="mb-4 flex items-baseline justify-between">
                    <div>
                      <h2 className="text-lg font-bold text-text">{cat}</h2>
                      <p className="text-xs text-muted">{CATEGORY_DESCRIPTIONS[cat]}</p>
                    </div>
                    <span className="text-xs text-muted">{tools.length} {tools.length === 1 ? 'tool' : 'tools'}</span>
                  </div>
                </Reveal>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {tools.map((t, i) => {
                    const Icon = toolIcon(t.icon)
                    const isFav = favs.includes(t.id)
                    return (
                      <motion.div
                        key={t.id}
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(i * 0.05, 0.4) }}
                      >
                        <Link to={`/tools/${t.slug}`} className="tool-card glass-card group relative flex h-full flex-col rounded-md p-5">
                          <div className="tool-glow" aria-hidden="true" />
                          <div className="mb-4 flex items-start justify-between">
                            <span className="flex h-11 w-11 items-center justify-center rounded-sm bg-brand-gradient/15 text-primary-bright transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                              <Icon size={20} />
                            </span>
                            <div className="flex items-center gap-1.5">
                              {t.popular && <Flame size={15} className="text-warning" />}
                              <button
                                onClick={(e) => { e.preventDefault(); toggleFav(t.id) }}
                                className={clsx('rounded-md p-1.5 transition-colors', isFav ? 'text-warning' : 'text-muted/50 hover:text-warning')}
                                aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
                              >
                                <Star size={15} fill={isFav ? 'currentColor' : 'none'} />
                              </button>
                            </div>
                          </div>
                          <div className="mb-2 flex items-center gap-2">
                            <Badge tone="muted">{t.category}</Badge>
                            <Badge tone={t.mode === 'AI' ? 'primary' : t.mode === 'Premium' ? 'warning' : 'accent'}>{t.mode}</Badge>
                          </div>
                          <h3 className="text-sm font-bold leading-snug text-text">{t.name}</h3>
                          <p className="mt-1.5 flex-1 text-xs leading-relaxed text-muted">{t.description}</p>
                          <p className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-accent-bright">
                            <span className="rounded bg-accent/10 px-1.5 py-0.5">Benefit</span> {t.benefit}
                          </p>
                          <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-accent-bright">
                            Open tool <ArrowRight size={13} className="transition-transform group-hover:translate-x-1" />
                          </span>
                        </Link>
                      </motion.div>
                    )
                  })}
                </div>
              </section>
            )
          })}
          {filtered.length === 0 && (
            <div className="py-16 text-center">
              <p className="text-muted">No tools match “{query}”.</p>
            </div>
          )}
        </div>
      </AnimatePresence>
    </div>
  )
}
