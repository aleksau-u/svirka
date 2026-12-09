import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  AlertTriangle,
  Banknote,
  Building2,
  CalendarDays,
  CheckCircle2,
  Loader2,
  LogIn,
  MapPin,
  MessageCircle,
  Mic2,
  PartyPopper,
  Phone,
  Plus,
  Radio,
  Send,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import AnimatedCheckmark from './AnimatedCheckmark'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { fetchEmergencyGigsData, type EmergencyGigsFetchResult } from '../lib/emergencyGigs'
import { addDays, formatDateLong, todayISO, toISODate } from '../lib/dates'
import { buildSosReplyMessage, buildViberUrl, buildWhatsAppUrl } from '../lib/messaging'
import { ALL_CITIES } from '../data/locations'
import type { EmergencyGig, GigListingType, Profile } from '../types/database'

interface EmergencyGigsModalProps {
  onClose: () => void
  initialShowForm?: boolean
  initialListingType?: GigListingType
  onRequireAuth?: () => void
}

type ListingFilterTab = 'all' | 'sos' | 'tender'

const SPRING_TRANSITION = { type: 'spring' as const, stiffness: 400, damping: 30 }

const SOS_GENRES = ['Pop/Rock', 'Narodna/Kafana', 'Akustika', 'DJ / House', 'Ex-Yu']
const EVENT_TYPES = ['Svadba', 'Rođendan', 'Žurka', 'Kafana/Klub']

const FILTER_TABS: { id: ListingFilterTab; label: string }[] = [
  { id: 'all', label: 'Svi oglasi' },
  { id: 'sos', label: 'Hitne zamjene (SOS)' },
  { id: 'tender', label: 'Svadbe i proslave' },
]

const INPUT_CLASS =
  'w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-sm outline-none transition placeholder:text-white/30 focus:border-cyan-500/50 focus:ring-2 focus:ring-cyan-500/20'

export default function EmergencyGigsModal({
  onClose,
  initialShowForm = false,
  initialListingType = 'sos',
  onRequireAuth,
}: EmergencyGigsModalProps) {
  const { profile } = useAuth()
  const [today] = useState(todayISO)

  const [gigs, setGigs] = useState<EmergencyGig[]>([])
  const [venues, setVenues] = useState<Map<string, Profile>>(new Map())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [realtimeLive, setRealtimeLive] = useState(false)
  const [activeTab, setActiveTab] = useState<ListingFilterTab>('all')

  // Forma za objavu novog oglasa (SOS ili tender za proslavu)
  const [showForm, setShowForm] = useState(initialShowForm)
  const [publishedType, setPublishedType] = useState<GigListingType | null>(null)
  const [listingType, setListingType] = useState<GigListingType>(initialListingType)
  const [eventType, setEventType] = useState<string>(EVENT_TYPES[0])
  const [city, setCity] = useState(profile?.city ?? '')
  const [eventDate, setEventDate] = useState(today)
  const [guestCount, setGuestCount] = useState('')
  const [selectedGenres, setSelectedGenres] = useState<string[]>([])
  const [budget, setBudget] = useState('')
  const [contactPhone, setContactPhone] = useState(profile?.phone_whatsapp ?? '')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [closingId, setClosingId] = useState<string | null>(null)

  const canPublish = Boolean(profile)

  const applyResult = useCallback((res: EmergencyGigsFetchResult) => {
    if (res.error) {
      setError(res.error)
    } else {
      setGigs(res.gigs)
      setVenues(res.venues)
      setError(null)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  useEffect(() => {
    let cancelled = false
    fetchEmergencyGigsData().then((res) => {
      if (!cancelled) applyResult(res)
    })

    const channel = supabase
      .channel('emergency-gigs-live')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'emergency_gigs',
        },
        () => {
          fetchEmergencyGigsData().then((res) => {
            if (!cancelled) applyResult(res)
          })
        },
      )
      .subscribe((status) => {
        if (!cancelled) setRealtimeLive(status === 'SUBSCRIBED')
      })

    return () => {
      cancelled = true
      setRealtimeLive(false)
      void supabase.removeChannel(channel)
    }
  }, [applyResult])

  const filteredGigs = useMemo(() => {
    if (activeTab === 'all') return gigs
    return gigs.filter((g) => (g.listing_type ?? 'sos') === activeTab)
  }, [gigs, activeTab])

  function toggleGenre(genre: string) {
    setSelectedGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre],
    )
  }

  async function handlePublish(e: FormEvent) {
    e.preventDefault()
    if (!profile) return
    setFormError(null)

    const trimmedCity = city.trim()
    if (!trimmedCity || !eventDate) {
      setFormError('Grad i datum su obavezni.')
      return
    }

    const parsedBudget = budget.trim() ? Number(budget) : null
    if (parsedBudget !== null && (Number.isNaN(parsedBudget) || parsedBudget < 0)) {
      setFormError('Unesi ispravan budžet.')
      return
    }

    const parsedGuests =
      listingType === 'tender' && guestCount.trim() ? Number(guestCount) : null
    if (parsedGuests !== null && (Number.isNaN(parsedGuests) || parsedGuests < 1)) {
      setFormError('Unesi ispravan okvirni broj gostiju.')
      return
    }

    setSubmitting(true)
    const publishedKind = listingType
    const { error: insertError } = await supabase.from('emergency_gigs').insert({
      venue_id: profile.id,
      city: trimmedCity,
      event_date: eventDate,
      genres_needed: selectedGenres,
      budget: parsedBudget !== null ? Math.round(parsedBudget) : null,
      notes: notes.trim() || null,
      is_active: true,
      listing_type: publishedKind,
      event_type: publishedKind === 'tender' ? eventType : null,
      guest_count: parsedGuests !== null ? Math.round(parsedGuests) : null,
      contact_phone: contactPhone.trim() || null,
    })

    if (insertError) {
      setFormError(`Greška pri objavi oglasa: ${insertError.message}`)
      setSubmitting(false)
      return
    }

    setSubmitting(false)
    setPublishedType(publishedKind)
    setSelectedGenres([])
    setBudget('')
    setGuestCount('')
    setNotes('')
    setEventDate(today)
    fetchEmergencyGigsData().then(applyResult)
  }

  async function handleDeactivate(gigId: string) {
    if (!profile || closingId) return
    setClosingId(gigId)
    const { error: updateError } = await supabase
      .from('emergency_gigs')
      .update({ is_active: false })
      .eq('id', gigId)
      .eq('venue_id', profile.id)

    if (updateError) {
      setError(`Nije moguće zatvoriti oglas: ${updateError.message}`)
    } else {
      setGigs((prev) => prev.filter((g) => g.id !== gigId))
    }
    setClosingId(null)
  }

  const isTenderForm = listingType === 'tender'

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sos-modal-title"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 360, damping: 32 }}
        className="relative flex max-h-[92vh] w-full max-w-[520px] flex-col rounded-t-3xl border border-white/[0.08] bg-[#0F141F]/95 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_-20px_60px_rgba(0,0,0,0.85)] backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Zaglavlje modala */}
        <div className="shrink-0 border-b border-white/[0.08] px-5 pb-3.5 pt-3">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/15" />
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-rose-500/35 bg-gradient-to-br from-rose-500/25 to-cyan-500/25">
                <Sparkles className="h-5 w-5 text-cyan-300" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h2 id="sos-modal-title" className="text-lg font-bold">
                    Oglasi i SOS zamjene
                  </h2>
                  {realtimeLive && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                      <Radio className="h-2.5 w-2.5 animate-pulse" /> Uživo
                    </span>
                  )}
                </div>
                <p className="text-xs text-white/60">
                  Hitne zamjene i oglasi za svadbe, rođendane i proslave
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Zatvori"
              className="rounded-full border border-white/[0.08] bg-white/[0.04] p-1.5 text-white/65 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>

          {/* Dugme za objavu oglasa */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.985 }}
            onClick={() => {
              setShowForm((prev) => !prev)
              setPublishedType(null)
              setFormError(null)
            }}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 py-2.5 text-xs font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
          >
            {showForm ? (
              <>
                <X className="h-4 w-4" /> Zatvori formu
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" /> Objavi oglas / traži zamjenu
              </>
            )}
          </motion.button>

          {/* Klizeći tabovi za filtriranje oglasa sa layoutId */}
          <div className="no-scrollbar -mx-5 mt-3 flex gap-1.5 overflow-x-auto px-5">
            {FILTER_TABS.map((tab) => {
              const active = activeTab === tab.id
              const isSosTab = tab.id === 'sos'
              return (
                <motion.button
                  key={tab.id}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative shrink-0 rounded-full px-3.5 py-1.5 text-xs transition-colors ${
                    active
                      ? isSosTab
                        ? 'font-semibold text-white'
                        : 'font-semibold text-slate-950'
                      : 'font-medium text-white/65 hover:text-white'
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId="sos-filter-tab-pill"
                      transition={SPRING_TRANSITION}
                      className={`absolute inset-0 rounded-full ${
                        isSosTab
                          ? 'bg-rose-500 shadow-lg shadow-rose-500/25'
                          : 'bg-gradient-to-r from-cyan-400 to-blue-600 shadow-lg shadow-cyan-500/20'
                      }`}
                    />
                  ) : (
                    <span className="absolute inset-0 rounded-full border border-white/[0.08] bg-white/[0.04]" />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </motion.button>
              )
            })}
          </div>
        </div>

        {/* Scroll sadržaj */}
        <div className="flex-1 space-y-3 overflow-y-auto p-5 pb-8">
          {/* Forma, poziv na prijavu za gosta ili animirana potvrda objave */}
          <AnimatePresence mode="wait">
            {showForm && !canPublish ? (
              <motion.div
                key="sos-auth-prompt"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="space-y-3 rounded-2xl border border-cyan-500/35 bg-[#070A10]/85 p-5 text-center shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
              >
                <p className="text-sm font-semibold text-white">
                  Prijavi se da objaviš oglas ili SOS zamjenu
                </p>
                <p className="text-xs leading-relaxed text-white/60">
                  Registracija traje manje od minuta i omogućava ti da odmah objaviš oglas svim
                  izvođačima u regionu.
                </p>
                {onRequireAuth && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      onClose()
                      onRequireAuth()
                    }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 py-2.5 text-xs font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
                  >
                    <LogIn className="h-4 w-4" />
                    Prijavi se ili napravi nalog
                  </motion.button>
                )}
              </motion.div>
            ) : canPublish && showForm && publishedType ? (
              <motion.div
                key="sos-publish-success"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="rounded-2xl border border-emerald-500/30 bg-[#070A10]/80 p-5 text-center shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]"
              >
                <AnimatedCheckmark
                  size={60}
                  tone={publishedType === 'sos' ? 'cyan' : 'emerald'}
                  className="mb-3"
                />
                <h3 className="text-base font-bold text-white">
                  {publishedType === 'sos'
                    ? 'SOS oglas je objavljen uživo!'
                    : 'Oglas za proslavu je objavljen!'}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-white/60">
                  Slobodni izvođači sada vide tvoj oglas u realnom vremenu i mogu ti se odmah javiti.
                </p>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    setPublishedType(null)
                    setShowForm(false)
                  }}
                  className="mt-4 w-full rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 py-2.5 text-xs font-semibold text-slate-950 shadow-lg shadow-cyan-500/20"
                >
                  Vidi aktivne oglase
                </motion.button>
              </motion.div>
            ) : canPublish && showForm ? (
              <motion.form
                key="sos-publish-form"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                onSubmit={handlePublish}
                className={`space-y-3 rounded-2xl border bg-[#070A10]/80 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] ${
                  isTenderForm ? 'border-cyan-500/40' : 'border-rose-500/35'
                }`}
              >
                {/* Prekidač tipa oglasa sa layoutId */}
                <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] p-1">
                  <button
                    type="button"
                    onClick={() => setListingType('sos')}
                    className={`relative rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${
                      !isTenderForm ? 'text-white' : 'text-white/60 hover:text-white'
                    }`}
                  >
                    {!isTenderForm && (
                      <motion.span
                        layoutId="sos-form-type-pill"
                        transition={SPRING_TRANSITION}
                        className="absolute inset-0 rounded-lg bg-rose-500 shadow-md shadow-rose-500/25"
                      />
                    )}
                    <span className="relative z-10">Hitna zamjena (SOS)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setListingType('tender')}
                    className={`relative rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${
                      isTenderForm ? 'text-slate-950' : 'text-white/60 hover:text-white'
                    }`}
                  >
                    {isTenderForm && (
                      <motion.span
                        layoutId="sos-form-type-pill"
                        transition={SPRING_TRANSITION}
                        className="absolute inset-0 rounded-lg bg-gradient-to-r from-cyan-400 to-blue-600 shadow-md shadow-cyan-500/20"
                      />
                    )}
                    <span className="relative z-10">Tražim bend (Proslava)</span>
                  </button>
                </div>

                <p className="text-[11px] text-white/55">
                  {isTenderForm
                    ? 'Objavi oglas za svadbu, rođendan ili proslavu na budući datum — slobodni izvođači će ti se javiti direktno.'
                    : 'Hitno ti treba zamjena za večeras ili narednih par dana.'}
                </p>

                {/* Tip proslave (samo za tender) */}
                {isTenderForm && (
                  <div>
                    <span className="mb-1.5 block text-xs text-white/60">Tip proslave</span>
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                      {EVENT_TYPES.map((type) => {
                        const active = eventType === type
                        return (
                          <button
                            key={type}
                            type="button"
                            onClick={() => setEventType(type)}
                            className={`rounded-xl border px-2.5 py-2 text-xs font-medium transition ${
                              active
                                ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                                : 'border-white/[0.08] bg-white/[0.04] text-white/70 hover:bg-white/[0.07]'
                            }`}
                          >
                            {type}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="mb-1 block text-xs text-white/60">Grad *</span>
                    <input
                      type="text"
                      required
                      list="svirka-sos-cities"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="npr. Podgorica"
                      className={INPUT_CLASS}
                    />
                    <datalist id="svirka-sos-cities">
                      {ALL_CITIES.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-xs text-white/60">Datum događaja *</span>
                    <input
                      type="date"
                      required
                      min={today}
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      className={`${INPUT_CLASS} tabular-nums [color-scheme:dark]`}
                    />
                  </label>
                </div>

                {/* Broj gostiju (tender) + Budžet */}
                <div className={isTenderForm ? 'grid grid-cols-2 gap-2.5' : ''}>
                  {isTenderForm && (
                    <label className="block">
                      <span className="mb-1 block text-xs text-white/60">Okvirni broj gostiju</span>
                      <input
                        type="number"
                        min={1}
                        step={5}
                        inputMode="numeric"
                        value={guestCount}
                        onChange={(e) => setGuestCount(e.target.value)}
                        placeholder="npr. 150"
                        className={`${INPUT_CLASS} tabular-nums`}
                      />
                    </label>
                  )}

                  <label className="block">
                    <span className="mb-1 block text-xs text-white/60">
                      {isTenderForm ? 'Planirani budžet (€)' : 'Budžet (€)'}
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={10}
                      inputMode="numeric"
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      placeholder={isTenderForm ? 'npr. 800' : 'npr. 300'}
                      className={`${INPUT_CLASS} tabular-nums`}
                    />
                  </label>
                </div>

                <div>
                  <span className="mb-1.5 block text-xs text-white/60">Potrebni žanrovi</span>
                  <div className="flex flex-wrap gap-1.5">
                    {SOS_GENRES.map((g) => {
                      const active = selectedGenres.includes(g)
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() => toggleGenre(g)}
                          className={`rounded-full border px-3 py-1 text-xs transition ${
                            active
                              ? isTenderForm
                                ? 'border-cyan-400/60 bg-gradient-to-r from-cyan-400 to-blue-600 font-semibold text-slate-950'
                                : 'border-rose-500 bg-rose-500 font-semibold text-white'
                              : 'border-white/[0.08] bg-white/[0.04] font-medium text-white/70 hover:bg-white/[0.08]'
                          }`}
                        >
                          {g}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <label className="block">
                  <span className="mb-1 block text-xs text-white/60">
                    Kontakt telefon (WhatsApp / Viber)
                  </span>
                  <input
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+382 67 123 456"
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs text-white/60">
                    {isTenderForm ? 'Opis događaja i želje' : 'Napomena'}
                  </span>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={
                      isTenderForm
                        ? 'npr. Svadba u restoranu, tražimo bend za 5h svirke (domaći pop/rock i narodna)...'
                        : profile?.role === 'performer'
                          ? 'npr. Tražim kolegu pjevača/klavijaturistu za zamjenu večeras od 21h...'
                          : profile?.role === 'client'
                            ? 'npr. Privatna proslava od 20h, hitno nam treba muzika!'
                            : 'npr. Svirka od 22h, obezbijeđeno ozvučenje, hitna zamjena!'
                    }
                    className={`${INPUT_CLASS} resize-none`}
                  />
                </label>

                {formError && (
                  <p className="rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-400">
                    {formError}
                  </p>
                )}

                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.985 }}
                  disabled={submitting}
                  className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition disabled:opacity-50 ${
                    isTenderForm
                      ? 'bg-gradient-to-r from-cyan-400 to-blue-600 text-slate-950 shadow-lg shadow-cyan-500/20 hover:brightness-110'
                      : 'bg-rose-500 text-white shadow-lg shadow-rose-500/25 hover:bg-rose-400'
                  }`}
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  {isTenderForm ? 'Objavi oglas za proslavu' : 'Objavi SOS oglas'}
                </motion.button>
              </motion.form>
            ) : null}
          </AnimatePresence>

          {error && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-400">
              {error}
            </p>
          )}

          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-7 w-7 animate-spin text-cyan-400" />
            </div>
          ) : filteredGigs.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-5 py-12 text-center">
              <CheckCircle2 className="h-9 w-9 text-emerald-400/75" />
              <p className="text-sm font-medium text-white/80">
                {activeTab === 'sos'
                  ? 'Trenutno nema aktivnih hitnih SOS oglasa.'
                  : activeTab === 'tender'
                    ? 'Trenutno nema aktivnih oglasa za svadbe i proslave.'
                    : 'Trenutno nema aktivnih oglasa.'}
              </p>
              <p className="text-xs text-white/50">
                Novi oglasi će se ovdje pojaviti automatski čim ih lokal ili organizator objavi.
              </p>
            </div>
          ) : (
            filteredGigs.map((gig) => {
              const venue = venues.get(gig.venue_id)
              const isTender = gig.listing_type === 'tender'
              const isClientGig = venue?.role === 'client'
              const isPerformerGig = venue?.role === 'performer'
              const tomorrowIso = toISODate(addDays(new Date(), 1))
              const isUrgentSos = !isTender && gig.event_date <= tomorrowIso
              const venueName =
                venue?.full_name ??
                (isPerformerGig ? 'Izvođač / Bend' : isClientGig ? 'Privatni organizator' : 'Lokal')
              const dateLabel = formatDateLong(gig.event_date)
              const isOwner = profile?.id === gig.venue_id

              const phone = gig.contact_phone || venue?.phone_whatsapp
              const replyMsg = buildSosReplyMessage({
                venueName,
                city: gig.city,
                dateLabel,
                listingType: gig.listing_type ?? 'sos',
                eventType: gig.event_type,
              })
              const waUrl = buildWhatsAppUrl(phone, replyMsg)
              const viberUrl = buildViberUrl(phone)

              const tenderBadgeText = [
                gig.event_type || 'Proslava',
                gig.guest_count ? `~${gig.guest_count} gostiju` : null,
              ]
                .filter(Boolean)
                .join(' • ')

              const cardBorderClass = isUrgentSos
                ? 'border-rose-500/35'
                : isPerformerGig
                  ? 'border-amber-500/30'
                  : 'border-cyan-500/30'

              return (
                <article
                  key={gig.id}
                  className={`space-y-3 rounded-2xl border bg-[#0F141F]/90 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl ${cardBorderClass}`}
                >
                  {/* Bedž tipa oglasa + budžet */}
                  <div className="flex items-center justify-between gap-2">
                    {isUrgentSos ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/20 px-2.5 py-1 text-[11px] font-bold tracking-wide text-rose-400">
                        <AlertTriangle className="h-3 w-3 shrink-0" />
                        HITNO
                      </span>
                    ) : isPerformerGig ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/12 px-2.5 py-1 text-[11px] font-semibold text-amber-300">
                        <Mic2 className="h-3 w-3 shrink-0 text-amber-400" />
                        <span>Bend traži zamjenu</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/35 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-300 tabular-nums">
                        <Sparkles className="h-3 w-3 shrink-0 text-cyan-400" />
                        <span>{isTender ? tenderBadgeText : 'Traži se muzika'}</span>
                      </span>
                    )}

                    {gig.budget != null ? (
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold tabular-nums ${
                          isPerformerGig
                            ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                            : 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300'
                        }`}
                      >
                        <Banknote
                          className={`h-3.5 w-3.5 ${isPerformerGig ? 'text-amber-400' : 'text-cyan-400'}`}
                        />
                        {gig.budget} €
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[11px] text-white/60">
                        Po dogovoru
                      </span>
                    )}
                  </div>

                  {/* Naslov i grad */}
                  <div className="min-w-0">
                    <h3 className="flex items-center gap-1.5 truncate text-base font-bold">
                      {isPerformerGig ? (
                        <Mic2 className="h-4 w-4 shrink-0 text-amber-400" />
                      ) : isTender || isClientGig ? (
                        <PartyPopper
                          className={`h-4 w-4 shrink-0 ${isUrgentSos ? 'text-rose-400' : 'text-cyan-400'}`}
                        />
                      ) : (
                        <Building2
                          className={`h-4 w-4 shrink-0 ${isUrgentSos ? 'text-rose-400' : 'text-cyan-400'}`}
                        />
                      )}
                      <span className="truncate">{venueName}</span>
                    </h3>
                    <p className="mt-0.5 flex items-center gap-2 text-xs text-white/60">
                      <span className="inline-flex items-center gap-1">
                        <MapPin
                          className={`h-3.5 w-3.5 shrink-0 ${isPerformerGig ? 'text-amber-400/80' : 'text-cyan-400/80'}`}
                        />
                        {gig.city}
                      </span>
                      {isTender && gig.guest_count && (
                        <span className="inline-flex items-center gap-1 text-white/55 tabular-nums">
                          <Users className="h-3.5 w-3.5 shrink-0" />
                          ~{gig.guest_count} gostiju
                        </span>
                      )}
                    </p>
                  </div>

                  {/* Datum i žanrovi */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium tabular-nums ${
                        isUrgentSos
                          ? 'border-rose-500/35 bg-rose-500/15 text-rose-400'
                          : isPerformerGig
                            ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                            : 'border-cyan-500/40 bg-cyan-500/10 text-cyan-200'
                      }`}
                    >
                      <CalendarDays className="h-3.5 w-3.5" />
                      {dateLabel}
                    </span>
                    {gig.genres_needed.map((genre) => (
                      <span
                        key={genre}
                        className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[11px] text-white/80"
                      >
                        {genre}
                      </span>
                    ))}
                  </div>

                  {gig.notes && (
                    <p className="rounded-xl border border-white/[0.06] bg-[#070A10]/75 px-3 py-2 text-xs leading-relaxed text-white/75">
                      {gig.notes}
                    </p>
                  )}

                  {/* Kontakt dugmad ili zatvaranje za vlasnika */}
                  {isOwner ? (
                    <button
                      type="button"
                      disabled={closingId === gig.id}
                      onClick={() => void handleDeactivate(gig.id)}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.04] py-2.5 text-xs font-semibold text-white/85 transition hover:bg-white/10 disabled:opacity-50"
                    >
                      {closingId === gig.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      )}
                      {isTender
                        ? 'Pronašao sam izvođača (zatvori oglas)'
                        : 'Pronašao sam zamjenu (zatvori oglas)'}
                    </button>
                  ) : waUrl || viberUrl ? (
                    <div className="grid grid-cols-2 gap-2">
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-1.5 rounded-xl bg-[#25D366] py-2.5 text-xs font-semibold text-slate-950 transition active:scale-[0.98]"
                        >
                          <MessageCircle className="h-4 w-4" />
                          Javi se na WhatsApp
                        </a>
                      )}
                      {viberUrl && (
                        <a
                          href={viberUrl}
                          className="flex items-center justify-center gap-1.5 rounded-xl bg-[#7360F2] py-2.5 text-xs font-semibold text-white transition active:scale-[0.98]"
                        >
                          <Phone className="h-4 w-4" />
                          Javi se na Viber
                        </a>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-white/50">
                      {isClientGig || isTender
                        ? 'Organizator nije ostavio WhatsApp / Viber broj telefona.'
                        : 'Lokal nije ostavio WhatsApp / Viber broj telefona.'}
                    </p>
                  )}
                </article>
              )
            })
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}
