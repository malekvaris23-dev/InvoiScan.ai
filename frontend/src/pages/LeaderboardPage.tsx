import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Trophy, Medal, Crown } from 'lucide-react'
import { useApp } from '@/lib/store'
import { api } from '@/lib/api'
import type { LeaderboardEntry } from '@/lib/types'
import { Skeleton, Avatar, Badge } from '@/components/ui'

const COLORS = ['#A855F7', '#06B6D4', '#22C55E', '#F59E0B', '#C084FC', '#22D3EE', '#94A3B8']

export default function LeaderboardPage() {
  const { user } = useApp()
  const [entries, setEntries] = useState<LeaderboardEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<{ leaderboard: LeaderboardEntry[] }>('/leaderboard').then((r) => { setEntries(r.leaderboard); setLoading(false) }).catch(() => setLoading(false))
  }, [])

  const max = entries[0]?.count || 1

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-warning/15 text-warning"><Trophy size={26} /></div>
        <h1 className="text-2xl font-extrabold text-text">Top processors</h1>
        <p className="mt-1 text-sm text-muted">Top 20 members ranked by invoices processed. Names and counts only — no email or private data.</p>
      </div>

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-md" />)}</div>
      ) : entries.length === 0 ? (
        <div className="rounded-md glass p-12 text-center">
          <p className="text-muted">No activity yet. Process your first invoice to take the top spot!</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-md glass">
          {entries.map((e, i) => {
            const isMe = user?.id === e.id
            return (
              <motion.div
                key={e.rank}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.05, 0.6) }}
                className={`flex items-center gap-4 border-b border-white/[0.05] px-5 py-4 transition-colors ${isMe ? 'bg-brand-gradient/10' : i < 3 ? 'bg-white/[0.02]' : ''} last:border-0`}
              >
                <span className={`w-10 shrink-0 text-center text-lg font-extrabold ${i === 0 ? 'text-warning' : i === 1 ? 'text-slate-300' : i === 2 ? 'text-amber-600' : 'text-muted'}`}>
                  {i === 0 ? <Crown size={20} className="inline text-warning" /> : `#${e.rank}`}
                </span>
                <Avatar name={e.name} size={38} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-semibold text-text">{e.name}</p>
                    {isMe && <Badge tone="primary">You</Badge>}
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/[0.06]">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: COLORS[i % COLORS.length] }}
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(6, (e.count / max) * 100)}%` }}
                      transition={{ duration: 0.7, delay: 0.1 + i * 0.04 }}
                    />
                  </div>
                </div>
                <span className="shrink-0 text-right">
                  <span className="block text-lg font-extrabold text-text">{e.count.toLocaleString()}</span>
                  <span className="text-[10px] uppercase tracking-wide text-muted">invoices</span>
                </span>
              </motion.div>
            )
          })}
        </div>
      )}

      <p className="text-center text-xs text-muted">Refresh after processing invoices to see your rank climb.</p>
    </div>
  )
}
