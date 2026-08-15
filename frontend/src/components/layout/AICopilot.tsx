import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, X, Send, Bot, Loader2 } from 'lucide-react'
import { useApp } from '@/lib/store'
import { api, ApiError } from '@/lib/api'

const SUGGESTIONS = [
  'How is my cash flow looking this month?',
  'Draft a friendly invoice reminder',
  'What are my biggest expenses?',
  'Summarize my recent sales and profit',
]

interface Msg {
  role: 'user' | 'assistant'
  text: string
}

function copilotPrompt(text: string): string {
  return `You are InvoiScan AI, a helpful small-business copilot. The user runs a small business and may not be an accountant. Answer clearly, practically and concisely. Use short paragraphs or bullet lists. If the question involves their numbers, explain the reasoning and assumptions.\n\nUser: ${text}`
}

export function AICopilot() {
  const { copilotOpen, setCopilotOpen, toastMessage, user } = useApp()
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (copilotOpen && messages.length === 0) {
      setMessages([{ role: 'assistant', text: "Hi, I'm your InvoiScan AI Copilot. Ask me about your invoices, cash flow, expenses, or anything about running your business." }])
    }
  }, [copilotOpen, messages.length])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, typing])

  const send = async (text: string) => {
    const q = text.trim()
    if (!q || typing) return
    setInput('')
    setMessages((m) => [...m, { role: 'user', text: q }])
    setTyping(true)
    try {
      const res = await api.post<{ ok: boolean; text: string; provider: string }>('/api/ai', { prompt: copilotPrompt(q), temperature: 0.4 })
      setMessages((m) => [...m, { role: 'assistant', text: res.text }])
      if (res.provider === 'local') {
        setTimeout(() => toastMessage('Using local engine — connect GEMINI_API_KEY for deeper answers', 'info'), 800)
      }
    } catch (err) {
      const code = err instanceof ApiError ? err.code : null
      setMessages((m) => [...m, { role: 'assistant', text: code === 'NO_CREDITS' ? 'You are out of credits for this period. Upgrade to Pro for unlimited AI answers.' : 'Sorry, something went wrong. Please try again.' }])
      if (code === 'NO_CREDITS') setCopilotOpen(false)
    } finally {
      setTyping(false)
    }
  }

  return (
    <>
      <motion.button
        className="fixed bottom-5 right-5 z-[60] flex h-14 w-14 items-center justify-center rounded-full bg-brand-gradient text-white shadow-glow"
        animate={{ scale: 1 }}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => setCopilotOpen(!copilotOpen)}
        aria-label={copilotOpen ? 'Close AI Copilot' : 'Open AI Copilot'}
      >
        <span className="absolute inset-0 rounded-full animate-breathe" aria-hidden="true" />
        {copilotOpen ? <X size={22} /> : <Sparkles size={22} className="relative" />}
      </motion.button>

      <AnimatePresence>
        {copilotOpen && (
          <motion.div
            className="fixed bottom-24 right-4 z-[60] flex h-[520px] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-md glass shadow-glass sm:right-5"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            role="dialog" aria-label="AI Copilot chat"
          >
            <div className="flex items-center gap-3 border-b border-white/10 bg-white/[0.03] px-4 py-3">
              <div className="relative">
                <Bot size={20} className="text-accent-bright" />
                <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-success" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold text-text">AI Copilot</p>
                <p className="text-[11px] text-muted">{user?.plan === 'free' ? '1 credit per question' : 'Unlimited on Pro'}</p>
              </div>
              <button onClick={() => setCopilotOpen(false)} className="rounded-md p-1.5 text-muted hover:bg-white/10 hover:text-text" aria-label="Close chat">
                <X size={16} />
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.map((m, i) => (
                <div key={i} className={`bubble-in flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] whitespace-pre-wrap rounded-sm px-3.5 py-2.5 text-[13px] leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-brand-gradient text-white'
                        : 'border border-white/10 bg-white/[0.05] text-text'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
              {typing && (
                <div className="flex items-center gap-2 text-muted">
                  <Loader2 size={14} className="animate-spin" />
                  <span className="text-xs">Thinking…</span>
                </div>
              )}
            </div>

            <div className="border-t border-white/10 p-3">
              <div className="mb-2 flex flex-wrap gap-1.5">
                {SUGGESTIONS.map((s) => (
                  <button key={s} onClick={() => send(s)} className="chip !text-[11px]">
                    {s}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => { e.preventDefault(); send(input) }}
                className="flex items-center gap-2"
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about your business…"
                  className="input !py-2 text-sm"
                  aria-label="Message the AI copilot"
                />
                <button type="submit" disabled={!input.trim() || typing} className="btn btn-primary !px-3" aria-label="Send message">
                  <Send size={16} />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
