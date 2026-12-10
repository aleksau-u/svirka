import { useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { AtSign, Loader2, Mail, MessageSquare, ShieldCheck, X } from 'lucide-react'
import AnimatedCheckmark from './AnimatedCheckmark'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'

interface ClaimProfileModalProps {
  performerId: string
  performerName: string
  onClose: () => void
}

const FALLBACK_STORAGE_KEY = 'svirka:claimRequests'

const INPUT_CLASS =
  'w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20'

function saveFallbackClaim(entry: {
  performerId: string
  performerName: string
  contact: string
  email: string | null
  note: string | null
}) {
  try {
    const raw = window.localStorage.getItem(FALLBACK_STORAGE_KEY)
    const existing = raw ? (JSON.parse(raw) as unknown[]) : []
    const next = [
      ...existing,
      { ...entry, createdAt: new Date().toISOString() },
    ]
    window.localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // ignore storage errors
  }
}

export default function ClaimProfileModal({
  performerId,
  performerName,
  onClose,
}: ClaimProfileModalProps) {
  const { user } = useAuth()
  const [contact, setContact] = useState('')
  const [email, setEmail] = useState(user?.email ?? '')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmedContact = contact.trim()
    if (trimmedContact.length < 3) {
      setError('Unesi svoj Instagram profil ili broj telefona.')
      return
    }

    setError(null)
    setSubmitting(true)

    const trimmedEmail = email.trim() || null
    const trimmedNote = note.trim() || null

    const { error: insertError } = await supabase.from('claim_requests').insert({
      performer_id: performerId,
      performer_name_snapshot: performerName,
      contact_instagram_or_phone: trimmedContact,
      contact_email: trimmedEmail,
      note: trimmedNote,
      requester_user_id: user?.id ?? null,
    })

    if (insertError) {
      console.warn('Supabase claim_requests fallback:', insertError.message)
      saveFallbackClaim({
        performerId,
        performerName,
        contact: trimmedContact,
        email: trimmedEmail,
        note: trimmedNote,
      })
    }

    setSubmitting(false)
    setSubmitted(true)
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="claim-modal-title"
        initial={{ opacity: 0, y: 36, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 360, damping: 30 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-t-3xl border border-white/[0.08] bg-[#0F141F]/95 p-5 pb-7 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_24px_70px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:rounded-3xl"
      >
        <div className="mx-auto mb-3.5 h-1 w-10 rounded-full bg-white/15 sm:hidden" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Zatvori"
          className="absolute right-4 top-4 rounded-full border border-white/[0.08] bg-white/[0.04] p-1.5 text-white/65 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {submitted ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="py-3 text-center"
          >
            <AnimatedCheckmark size={64} tone="emerald" className="mb-4" />
            <h2 id="claim-modal-title" className="text-lg font-bold text-white">
              Zahtjev je poslat!
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-white/70">
              Zahtjev je poslat! Javićemo vam se uskoro da vam prebacimo uređivanje profila{' '}
              <strong className="text-amber-300">{performerName}</strong>.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 w-full rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110"
            >
              U redu
            </button>
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-start gap-3 pr-7">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/35 bg-amber-500/15 text-amber-400">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <h2 id="claim-modal-title" className="text-base font-bold text-white">
                  Preuzmi profil
                </h2>
                <p className="mt-0.5 text-xs text-white/60">
                  Profil: <span className="font-semibold text-amber-300">{performerName}</span>
                </p>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-white/65">
              Ostavite svoj Instagram nalog ili broj telefona radi brze provjere — čim potvrdimo da
              predstavljate ovaj bend ili izvođača, prebacićemo vam potpunu kontrolu nad kalendarom,
              cijenama i fotogalerijom.
            </p>

            <label className="block">
              <span className="mb-1 flex items-center gap-1.5 text-xs text-white/65">
                <AtSign className="h-3.5 w-3.5 text-amber-400" />
                Instagram profil ili broj telefona *
              </span>
              <input
                type="text"
                required
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="npr. @moj_bend ili +387 65 123 456"
                className={INPUT_CLASS}
              />
            </label>

            <label className="block">
              <span className="mb-1 flex items-center gap-1.5 text-xs text-white/65">
                <Mail className="h-3.5 w-3.5 text-amber-400" />
                Email adresa (opcionalno)
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ime@email.com"
                className={INPUT_CLASS}
              />
            </label>

            <label className="block">
              <span className="mb-1 flex items-center gap-1.5 text-xs text-white/65">
                <MessageSquare className="h-3.5 w-3.5 text-amber-400" />
                Napomena (opcionalno)
              </span>
              <textarea
                rows={2}
                maxLength={500}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="npr. Menadžer benda / pjevač, link do profila..."
                className={`${INPUT_CLASS} resize-none`}
              />
            </label>

            {error && (
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-400">
                {error}
              </p>
            )}

            <motion.button
              type="submit"
              whileTap={{ scale: 0.985 }}
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110 disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Pošalji zahtjev za preuzimanje
            </motion.button>
          </form>
        )}
      </motion.div>
    </motion.div>
  )
}
