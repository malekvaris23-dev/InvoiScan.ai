import { create } from 'zustand'
import { api, ApiError } from './api'
import type { User, MetaInfo, ActivityItem } from './types'

interface AppState {
  user: User | null
  meta: MetaInfo | null
  activity: ActivityItem[]
  booting: boolean
  toast: { id: number; message: string; kind: 'success' | 'error' | 'info' } | null
  copilotOpen: boolean
  paletteOpen: boolean
  setUser: (u: User | null) => void
  setMeta: (m: MetaInfo | null) => void
  pushActivity: (a: ActivityItem) => void
  toastMessage: (message: string, kind?: 'success' | 'error' | 'info') => void
  setCopilotOpen: (v: boolean) => void
  setPaletteOpen: (v: boolean) => void
  boot: () => Promise<void>
}

export const useApp = create<AppState>((set, get) => ({
  user: null,
  meta: null,
  activity: [],
  booting: true,
  toast: null,
  copilotOpen: false,
  paletteOpen: false,

  setUser: (u) => {
    if (u) {
      localStorage.setItem('iv_user', JSON.stringify(u))
    } else {
      localStorage.removeItem('iv_user')
    }
    set({ user: u })
  },

  setMeta: (m) => set({ meta: m }),

  pushActivity: (a) => set((s) => ({ activity: [a, ...s.activity].slice(0, 20) })),

  toastMessage: (message, kind = 'success') => {
    const id = Date.now() + Math.random()
    set({ toast: { id, message, kind } })
    setTimeout(() => {
      if (get().toast?.id === id) set({ toast: null })
    }, 3200)
  },

  setCopilotOpen: (v) => set({ copilotOpen: v }),
  setPaletteOpen: (v) => set({ paletteOpen: v }),

  boot: async () => {
    try {
      const [meta, me] = await Promise.all([api.get<MetaInfo>('/meta').catch(() => null), api.get<{ user: User }>('/auth/me').catch(() => null)])
      set({ meta, user: me?.user || null, booting: false })
      if (me?.user) {
        api.get<{ activity: ActivityItem[] }>('/activity').then((r) => set({ activity: r.activity })).catch(() => {})
      }
    } catch {
      set({ booting: false })
    }
  },
}))

export function handleError(err: unknown, toast: (m: string, k?: 'error' | 'success' | 'info') => void): void {
  const msg = err instanceof ApiError ? err.message : err instanceof Error ? err.message : 'Something went wrong.'
  toast(msg, 'error')
}
