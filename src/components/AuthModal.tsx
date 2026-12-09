import { useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { Loader2, Lock, Mail } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

interface AuthModalProps {
  onContinueAsGuest: () => void
}

type Mode = 'signin' | 'signup'

export default function AuthModal({ onContinueAsGuest }: AuthModalProps) {
  const { signIn, signInWithGoogle, signUp } = useAuth()
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  const isSignUp = mode === 'signup'
  const busy = submitting || googleLoading

  async function handleGoogleSignIn() {
    setError(null)
    setInfo(null)
    setGoogleLoading(true)
    const res = await signInWithGoogle()
    if (res.error) {
      setError(res.error)
      setGoogleLoading(false)
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setInfo(null)
    setSubmitting(true)

    if (isSignUp) {
      const res = await signUp(email.trim(), password)
      if (res.error) setError(res.error)
      else if (res.needsEmailConfirmation) {
        setInfo('Poslali smo ti email za potvrdu. Potvrdi nalog pa se prijavi.')
        setMode('signin')
      }
    } else {
      const res = await signIn(email.trim(), password)
      if (res.error) setError(res.error)
    }

    setSubmitting(false)
  }

  function switchMode() {
    setMode(isSignUp ? 'signin' : 'signup')
    setError(null)
    setInfo(null)
  }

  return (
    <div className="flex min-h-screen flex-col justify-center px-6 py-10">
      <div className="mb-8 text-center">
        <div
          aria-label="Svirka"
          className="mb-2 inline-flex items-center justify-center gap-1.5 drop-shadow-[0_0_24px_rgba(34,211,238,0.22)]"
        >
          <img src="/logo.svg" alt="" aria-hidden="true" className="h-11 w-11 object-contain" />
          <h1 className="bg-[linear-gradient(180deg,#FF6B00_0%,#FF9A3C_38%,#38BDF8_65%,#0088FF_100%)] bg-clip-text text-3xl font-extrabold uppercase leading-none tracking-wider text-transparent">
            VIRKA
          </h1>
        </div>
        <p className="mt-2 text-sm text-white/60">
          Bukiraj klupske izvođače direktno, bez posrednika.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl"
      >
        <h2 className="text-lg font-semibold">{isSignUp ? 'Registracija' : 'Prijava'}</h2>

        <motion.button
          type="button"
          whileTap={{ scale: 0.985 }}
          disabled={busy}
          onClick={handleGoogleSignIn}
          className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-white/[0.12] bg-white/[0.06] py-3 text-sm font-semibold text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] transition hover:border-cyan-400/50 hover:bg-white/[0.1] disabled:opacity-60"
        >
          {googleLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
          ) : (
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.87-3c-1.07.72-2.45 1.14-4.07 1.14-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1A12 12 0 0 0 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.27a7.2 7.2 0 0 1 0-4.54v-3.1H1.27a12 12 0 0 0 0 10.74l4-3.1z"
              />
              <path
                fill="#EA4335"
                d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.27 6.63l4 3.1C6.22 6.88 8.87 4.77 12 4.77z"
              />
            </svg>
          )}
          Nastavi sa Google nalogom
        </motion.button>

        <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-white/35">
          <span className="h-px flex-1 bg-white/[0.08]" />
          ili email
          <span className="h-px flex-1 bg-white/[0.08]" />
        </div>

        <label className="block">
          <span className="mb-1 block text-xs text-white/60">Email</span>
          <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 transition focus-within:border-cyan-500/50 focus-within:ring-2 focus-within:ring-cyan-500/20">
            <Mail className="h-4 w-4 text-white/40" />
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ime@email.com"
              className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-white/30"
            />
          </div>
        </label>

        <label className="block">
          <span className="mb-1 block text-xs text-white/60">Lozinka</span>
          <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 transition focus-within:border-cyan-500/50 focus-within:ring-2 focus-within:ring-cyan-500/20">
            <Lock className="h-4 w-4 text-white/40" />
            <input
              type="password"
              required
              minLength={6}
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Najmanje 6 karaktera"
              className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-white/30"
            />
          </div>
        </label>

        {error && (
          <p className="rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-2 text-sm text-rose-400">
            {error}
          </p>
        )}
        {info && (
          <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3 py-2 text-sm text-emerald-400">
            {info}
          </p>
        )}

        <motion.button
          type="submit"
          whileTap={{ scale: 0.985 }}
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {isSignUp ? 'Napravi nalog' : 'Prijavi se'}
        </motion.button>

        <p className="text-center text-sm text-white/60">
          {isSignUp ? 'Već imaš nalog?' : 'Nemaš nalog?'}{' '}
          <button
            type="button"
            onClick={switchMode}
            className="font-semibold text-cyan-400 transition hover:text-cyan-300"
          >
            {isSignUp ? 'Prijavi se' : 'Registruj se'}
          </button>
        </p>
      </form>

      <motion.button
        type="button"
        whileTap={{ scale: 0.985 }}
        onClick={onContinueAsGuest}
        className="mt-4 w-full rounded-xl border border-white/[0.08] bg-[#0F141F]/90 py-3 text-sm font-semibold text-white/90 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl transition hover:border-cyan-500/40"
      >
        Nastavi kao gost
      </motion.button>
      <p className="mt-2 text-center text-xs text-white/40">
        Gost može da pregleda profile, video i kalendare bez registracije.
      </p>
    </div>
  )
}
