import { useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { Building2, Loader2, Mic2, PartyPopper } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import RegionalPhoneInput from './RegionalPhoneInput'
import { normalizeRegionalPhone, type RegionalCountryCode } from '../lib/messaging'
import { supabase } from '../lib/supabase'
import type { UserRole } from '../types/database'

const ROLES: { value: UserRole; label: string; hint: string; icon: typeof Mic2 }[] = [
  { value: 'performer', label: 'Izvođač / Bend', hint: 'Primam upite za nastupe', icon: Mic2 },
  { value: 'venue', label: 'Lokal / Klub', hint: 'Tražim izvođače', icon: Building2 },
  {
    value: 'client',
    label: 'Privatno lice',
    hint: 'Tražim muziku za svadbu, rođendan ili privatnu proslavu',
    icon: PartyPopper,
  },
]

const INTENDED_ROLE_KEY = 'svirka:intendedRole'

function consumeIntendedRole(): UserRole | null {
  try {
    const saved = sessionStorage.getItem(INTENDED_ROLE_KEY)
    sessionStorage.removeItem(INTENDED_ROLE_KEY)
    if (saved === 'performer' || saved === 'venue' || saved === 'client') {
      return saved
    }
    return null
  } catch {
    return null
  }
}

export default function OnboardingScreen() {
  const { user, refreshProfile, signOut } = useAuth()
  const [role, setRole] = useState<UserRole | null>(() => consumeIntendedRole())
  const [fullName, setFullName] = useState(() => {
    const meta = user?.user_metadata as Record<string, unknown> | undefined
    const name = meta?.full_name ?? meta?.name
    return typeof name === 'string' ? name : ''
  })
  const [city, setCity] = useState('')
  const [phoneCountry, setPhoneCountry] = useState<RegionalCountryCode>('387')
  const [phoneLocal, setPhoneLocal] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!user) return null

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!user || !role) {
      setError('Izaberi ulogu.')
      return
    }
    setError(null)
    setSubmitting(true)

    const meta = user.user_metadata as Record<string, unknown> | undefined
    const oauthAvatar =
      typeof meta?.avatar_url === 'string'
        ? meta.avatar_url
        : typeof meta?.picture === 'string'
          ? meta.picture
          : null

    const normalizedPhone = normalizeRegionalPhone(phoneCountry, phoneLocal)
    if (phoneLocal.trim() && !normalizedPhone) {
      setError('Unesi ispravan broj telefona (najmanje 6 cifara) ili ostavi prazno.')
      setSubmitting(false)
      return
    }

    const { error: profileError } = await supabase.from('profiles').upsert({
      id: user.id,
      role,
      full_name: fullName.trim(),
      city: city.trim(),
      phone_whatsapp: normalizedPhone,
      ...(oauthAvatar ? { avatar_url: oauthAvatar } : {}),
    })
    if (profileError) {
      setError(`Greška pri čuvanju profila: ${profileError.message}`)
      setSubmitting(false)
      return
    }

    if (role === 'performer') {
      const { error: detailsError } = await supabase
        .from('performer_details')
        .upsert({ performer_id: user.id }, { onConflict: 'performer_id' })
      if (detailsError) {
        setError(`Greška pri kreiranju detalja izvođača: ${detailsError.message}`)
        setSubmitting(false)
        return
      }
    }

    await refreshProfile()
    setSubmitting(false)
  }

  const nameLabel =
    role === 'client'
      ? 'Ime i prezime'
      : role === 'venue'
        ? 'Naziv lokala / kluba'
        : role === 'performer'
          ? 'Ime / Naziv benda'
          : 'Ime / Naziv'

  const namePlaceholder =
    role === 'client'
      ? 'npr. Marko Marković'
      : role === 'venue'
        ? 'npr. Club Velvet'
        : 'npr. Band Nova'

  return (
    <div className="flex min-h-screen flex-col justify-center px-6 py-10">
      <h1 className="text-2xl font-bold">Dobrodošao na Svirku 🎶</h1>
      <p className="mb-6 mt-1 text-sm text-white/60">Još par podataka da završimo tvoj profil.</p>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-2 gap-3">
          {ROLES.map(({ value, label, hint, icon: Icon }) => {
            const selected = role === value
            const isFullWidth = value === 'client'
            return (
              <motion.button
                key={value}
                type="button"
                whileTap={{ scale: 0.985 }}
                onClick={() => setRole(value)}
                className={`rounded-2xl border p-4 text-left shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl transition-colors ${
                  isFullWidth ? 'col-span-2 flex items-center gap-3.5' : ''
                } ${
                  selected
                    ? 'border-cyan-500/50 bg-cyan-500/15'
                    : 'border-white/[0.08] bg-[#0F141F]/90 hover:border-cyan-500/35'
                }`}
              >
                <Icon
                  className={`${isFullWidth ? 'h-7 w-7 shrink-0' : 'mb-3 h-7 w-7'} ${
                    selected ? 'text-cyan-400' : 'text-white/55'
                  }`}
                />
                <div>
                  <div className="text-sm font-semibold">{label}</div>
                  <div className="mt-1 text-xs text-white/50">{hint}</div>
                </div>
              </motion.button>
            )
          })}
        </div>

        <Field label={nameLabel} value={fullName} onChange={setFullName} required placeholder={namePlaceholder} />
        <Field label="Grad" value={city} onChange={setCity} required placeholder="npr. Sarajevo" />
        <RegionalPhoneInput
          id="onboarding-phone"
          countryCode={phoneCountry}
          localNumber={phoneLocal}
          onCountryCodeChange={setPhoneCountry}
          onLocalNumberChange={setPhoneLocal}
          accent={role === 'performer' ? 'amber' : 'cyan'}
        />

        {error && (
          <p className="rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-2 text-sm text-rose-400">
            {error}
          </p>
        )}

        <motion.button
          type="submit"
          whileTap={{ scale: 0.985 }}
          disabled={submitting || !role}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:opacity-50"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Sačuvaj i nastavi
        </motion.button>

        <button
          type="button"
          onClick={() => void signOut()}
          className="w-full text-center text-xs text-white/45 underline transition hover:text-white/75"
        >
          Odjavi se
        </button>
      </form>
    </div>
  )
}

interface FieldProps {
  label: string
  value: string
  onChange: (v: string) => void
  required?: boolean
  placeholder?: string
  type?: string
}

function Field({ label, value, onChange, required, placeholder, type = 'text' }: FieldProps) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-white/60">{label}</span>
      <input
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-3 text-sm outline-none transition placeholder:text-white/30 focus:border-cyan-500/50 focus:ring-2 focus:ring-cyan-500/20 ${
          type === 'tel' ? 'tabular-nums' : ''
        }`}
      />
    </label>
  )
}
