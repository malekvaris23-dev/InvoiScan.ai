import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Mail, Lock, User, Eye, EyeOff, Loader2, ShieldCheck, ArrowRight, Check } from 'lucide-react'
import { useApp } from '@/lib/store'
import { api, ApiError } from '@/lib/api'
import type { MetaInfo } from '@/lib/types'
import { Wordmark } from '@/components/ui'

export default function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const { setUser, setMeta, toastMessage, pushActivity } = useApp()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isLogin = mode === 'login'

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!isLogin && password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    setBusy(true)
    try {
      const res = await api.post<{ token: string; user: any }>(isLogin ? '/auth/login' : '/auth/register', isLogin ? { email, password } : { email, password, name })
      localStorage.setItem('iv_token', res.token)
      setUser(res.user)
      if (!isLogin) pushActivity({ id: 'welcome', type: 'auth', text: `Welcome to InvoiScan, ${res.user.name}!`, at: Date.now() })
      toastMessage(isLogin ? 'Welcome back!' : 'Account created — 3 free credits added')
      setMeta(await api.get<MetaInfo>('/meta').catch(() => null))
      navigate('/dashboard')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  const googleLogin = async () => {
    setError(null)
    setBusy(true)
    try {
      const res = await api.post<{ token: string; user: any }>('/auth/google', { email: `demo.google@invoiscan.ai`, name: 'Google Demo' })
      localStorage.setItem('iv_token', res.token)
      setUser(res.user)
      toastMessage('Signed in with Google (demo)')
      navigate('/dashboard')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Google sign-in failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Link to="/" aria-label="Home"><Wordmark /></Link>
        </div>
        <div className="glass-card rounded-md p-7">
          <h1 className="text-xl font-bold text-text">{isLogin ? 'Welcome back' : 'Create your account'}</h1>
          <p className="mt-1 text-sm text-muted">{isLogin ? 'Sign in to your InvoiScan workspace.' : 'Start with 3 free credits. No credit card needed.'}</p>

          <div className="mt-6 space-y-3">
            <button onClick={googleLogin} disabled={busy} className="btn btn-ghost w-full !py-2.5">
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
              </svg>
              Continue with Google
            </button>
          </div>

          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-white/10" />
            <span className="text-xs uppercase tracking-widest text-muted">or</span>
            <span className="h-px flex-1 bg-white/10" />
          </div>

          <form onSubmit={submit} className="space-y-4">
            {!isLogin && (
              <div>
                <label htmlFor="name" className="label">Name</label>
                <div className="relative">
                  <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                  <input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Alex Rivera" className="input !pl-10" autoComplete="name" />
                </div>
              </div>
            )}
            <div>
              <label htmlFor="email" className="label">Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" className="input !pl-10" autoComplete="email" required />
              </div>
            </div>
            <div>
              <label htmlFor="password" className="label">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input id="password" type={showPw ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={isLogin ? '••••••••' : 'At least 8 characters'} className="input !pl-10 !pr-10" autoComplete={isLogin ? 'current-password' : 'new-password'} required />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-text" aria-label={showPw ? 'Hide password' : 'Show password'}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            {error && <p role="alert" className="rounded-sm border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
            <button type="submit" disabled={busy} className="btn btn-primary w-full !py-2.5">
              {busy ? <Loader2 size={16} className="animate-spin" /> : isLogin ? 'Sign in' : 'Create account'}
              {!busy && <ArrowRight size={16} />}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-muted">
            {isLogin ? 'New to InvoiScan? ' : 'Already have an account? '}
            <Link to={isLogin ? '/auth/signup' : '/auth/login'} className="font-semibold text-accent-bright hover:underline">
              {isLogin ? 'Create an account' : 'Sign in'}
            </Link>
          </p>
        </div>

        <div className="mt-6 flex items-center justify-center gap-5 text-xs text-muted">
          <span className="flex items-center gap-1.5"><ShieldCheck size={13} className="text-success" /> Encrypted</span>
          <span className="flex items-center gap-1.5"><Check size={13} className="text-success" /> No guests</span>
          <span className="flex items-center gap-1.5"><Check size={13} className="text-success" /> 3 free credits</span>
        </div>
      </motion.div>
    </div>
  )
}
