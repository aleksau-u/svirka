import { useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  Film,
  Loader2,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Mic2,
  PartyPopper,
  Phone,
  Save,
  UserCog,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { navigate, performerPath } from '../lib/router'
import PerformerCalendarManager from '../components/PerformerCalendarManager'
import PerformerProfileEditor from '../components/PerformerProfileEditor'
import PerformerMediaUploader from '../components/PerformerMediaUploader'
import CuratedCatalogSection from '../components/CuratedCatalogSection'
import type { Profile } from '../types/database'

type DashboardTab = 'calendar' | 'profile' | 'media'

const SPRING_TRANSITION = { type: 'spring' as const, stiffness: 400, damping: 30 }

const DASHBOARD_TABS: { id: DashboardTab; label: string; icon: typeof CalendarDays }[] = [
  { id: 'calendar', label: 'Kalendar', icon: CalendarDays },
  { id: 'profile', label: 'Uredi profil', icon: UserCog },
  { id: 'media', label: 'Video i slike', icon: Film },
]

function VenueProfileView({
  profile,
  email,
  onSignOut,
}: {
  profile: Profile
  email: string | undefined
  onSignOut: () => Promise<void>
}) {
  const { refreshProfile } = useAuth()
  const isClient = profile.role === 'client'
  const [fullName, setFullName] = useState(profile.full_name)
  const [city, setCity] = useState(profile.city)
  const [phone, setPhone] = useState(profile.phone_whatsapp ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSaved(false)

    const trimmedName = fullName.trim()
    const trimmedCity = city.trim()
    if (!trimmedName || !trimmedCity) {
      setError(
        isClient ? 'Ime i prezime i grad su obavezni.' : 'Naziv lokala i grad su obavezni.',
      )
      return
    }

    setSaving(true)
    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        full_name: trimmedName,
        city: trimmedCity,
        phone_whatsapp: phone.trim() || null,
      })
      .eq('id', profile.id)

    if (updateError) {
      setError(`Greška pri čuvanju profila: ${updateError.message}`)
    } else {
      await refreshProfile()
      setSaved(true)
    }
    setSaving(false)
  }

  return (
    <div className="space-y-4">
      {/* Sažetak profila lokala / privatnog organizatora */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 text-slate-950 shadow-lg shadow-cyan-500/20">
            {isClient ? <PartyPopper className="h-6 w-6" /> : <Building2 className="h-6 w-6" />}
          </span>
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold">{profile.full_name}</p>
            <p className="text-sm text-white/60">
              {isClient ? 'Privatni organizator' : 'Lokal / Klub'}
            </p>
          </div>
        </div>
        <div className="mt-3 space-y-1.5 text-sm text-white/70">
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-cyan-400" /> {profile.city}
          </p>
          {email && (
            <p className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-white/40" /> {email}
            </p>
          )}
          {profile.phone_whatsapp && (
            <p className="flex items-center gap-2 tabular-nums">
              <Phone className="h-4 w-4 text-white/40" /> {profile.phone_whatsapp}
            </p>
          )}
        </div>
      </div>

      {/* Izmjena podataka lokala */}
      <form
        onSubmit={handleSave}
        className="space-y-3.5 rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl"
      >
        <h2 className="text-base font-semibold">
          {isClient ? 'Uredi moje podatke' : 'Uredi podatke lokala'}
        </h2>

        <label className="block">
          <span className="mb-1 block text-xs text-white/60">
            {isClient ? 'Ime i prezime *' : 'Naziv lokala / kluba *'}
          </span>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value)
              setSaved(false)
            }}
            placeholder={isClient ? 'npr. Marko Marković' : 'npr. Club Velvet'}
            className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2.5 text-sm outline-none transition placeholder:text-white/30 focus:border-cyan-500/50 focus:ring-2 focus:ring-cyan-500/20"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-xs text-white/60">Grad *</span>
          <input
            type="text"
            required
            value={city}
            onChange={(e) => {
              setCity(e.target.value)
              setSaved(false)
            }}
            placeholder="npr. Beograd"
            className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2.5 text-sm outline-none transition placeholder:text-white/30 focus:border-cyan-500/50 focus:ring-2 focus:ring-cyan-500/20"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-xs text-white/60">WhatsApp / Viber broj</span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value)
              setSaved(false)
            }}
            placeholder="+381 60 123 4567"
            className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2.5 text-sm tabular-nums outline-none transition placeholder:text-white/30 focus:border-cyan-500/50 focus:ring-2 focus:ring-cyan-500/20"
          />
        </label>

        {error && (
          <p className="rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-400">
            {error}
          </p>
        )}

        {saved && (
          <p className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3 py-2 text-xs font-medium text-emerald-400">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> Podaci su uspješno ažurirani.
          </p>
        )}

        <motion.button
          type="submit"
          whileTap={{ scale: 0.98 }}
          disabled={saving}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Sačuvaj izmjene
        </motion.button>
      </form>

      <motion.button
        type="button"
        whileTap={{ scale: 0.985 }}
        onClick={() => void onSignOut()}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-[#0F141F]/90 py-3 text-sm font-semibold text-white/80 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl transition hover:border-white/15 hover:text-white"
      >
        <LogOut className="h-4 w-4" /> Odjavi se
      </motion.button>
    </div>
  )
}

function PerformerDashboard({
  profile,
  email,
  onSignOut,
}: {
  profile: Profile
  email: string | undefined
  onSignOut: () => Promise<void>
}) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('calendar')

  return (
    <div className="space-y-4">
      {/* Zaglavlje izvođača */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-lg shadow-amber-500/20">
              <Mic2 className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold">{profile.full_name}</p>
              <p className="truncate text-xs text-white/60">
                Izvođač · {profile.city}
                {email ? ` · ${email}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void onSignOut()}
            aria-label="Odjavi se"
            title="Odjavi se"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-white/70 transition hover:border-amber-500/40 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => navigate(performerPath(profile.id))}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.04] py-2 text-xs font-medium text-white/85 transition hover:border-amber-500/40 hover:text-amber-300"
        >
          <ExternalLink className="h-3.5 w-3.5 text-amber-400" /> Pogledaj moj javni EPK profil
        </button>
      </div>

      {/* 3 klizeća taba Performer Dashboard-a sa layoutId */}
      <div
        role="tablist"
        aria-label="Performer Dashboard"
        className="grid grid-cols-3 gap-1.5 rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-1.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl"
      >
        {DASHBOARD_TABS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id
          return (
            <motion.button
              key={id}
              type="button"
              role="tab"
              whileTap={{ scale: 0.97 }}
              aria-selected={active}
              onClick={() => setActiveTab(id)}
              className={`relative flex flex-col items-center justify-center gap-1 rounded-xl py-2.5 text-xs font-semibold transition-colors ${
                active ? 'text-slate-950' : 'text-white/60 hover:text-white/90'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="profile-dashboard-tab-pill"
                  transition={SPRING_TRANSITION}
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 shadow-lg shadow-amber-500/20"
                />
              )}
              <Icon className="relative z-10 h-4 w-4" />
              <span className="relative z-10">{label}</span>
            </motion.button>
          )
        })}
      </div>

      {/* Sadržaj aktivnog taba */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
        >
          {activeTab === 'calendar' && <PerformerCalendarManager performerId={profile.id} />}
          {activeTab === 'profile' && <PerformerProfileEditor profile={profile} />}
          {activeTab === 'media' && <PerformerMediaUploader performerId={profile.id} />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

export function ProfilePage({ onSignInClick }: { onSignInClick: () => void }) {
  const { user, profile, signOut } = useAuth()

  return (
    <div className="space-y-4 p-4 md:mx-auto md:max-w-2xl md:px-0">
      <h1 className="text-2xl font-bold">
        {profile?.role === 'performer' ? 'Performer Dashboard' : 'Profil'}
      </h1>

      {user && profile ? (
        <div className="space-y-5">
          {profile.role === 'performer' ? (
            <PerformerDashboard profile={profile} email={user.email} onSignOut={signOut} />
          ) : (
            <VenueProfileView profile={profile} email={user.email} onSignOut={signOut} />
          )}
          <CuratedCatalogSection curatorUserId={user.id} />
        </div>
      ) : (
        <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
          <p className="text-lg font-semibold">Gost</p>
          <p className="text-sm text-white/60">
            Pregledaš aplikaciju bez naloga. Prijavi se da bi slao upite.
          </p>
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={onSignInClick}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
          >
            <LogIn className="h-4 w-4" /> Prijavi se
          </motion.button>
        </div>
      )}
    </div>
  )
}
