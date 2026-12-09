import { useEffect, useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import {
  AlertCircle,
  AlertTriangle,
  Banknote,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  MessageCircle,
  MessageSquare,
  Package,
  PartyPopper,
  Phone,
  Send,
  X,
} from 'lucide-react'
import AnimatedCheckmark from './AnimatedCheckmark'
import { supabase } from '../lib/supabase'
import { formatDateLong } from '../lib/dates'
import {
  buildBookingReminderMessage,
  buildViberUrl,
  buildWhatsAppUrl,
} from '../lib/messaging'
import type { PerformerView } from '../lib/performers'
import type {
  CalendarBlock,
  CalendarBlockStatus,
  PerformancePackage,
  Profile,
} from '../types/database'

interface BookingBottomSheetProps {
  performer: PerformerView
  profile: Profile | null
  initialBlocks: CalendarBlock[]
  selectedDate: string
  selectedPackage?: PerformancePackage | null
  onClose: () => void
  onChangeDate: () => void
  onGoToInquiries: () => void
}

const OCCASION_PRESETS = ['Svadba', 'Rođendan', 'Privatna žurka', 'Krštenje', 'Ostalo'] as const

const DURATION_OPTIONS = [
  { label: '2-3 sata (Klupska svirka)', value: '2-3 sata' },
  { label: '4-5 sati', value: '4-5 sati' },
  { label: 'Cijelo veče (Svadba / Proslava)', value: 'Cijelo veče' },
] as const

const INPUT_CLASS =
  'w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2.5 text-sm outline-none transition placeholder:text-white/30 focus:border-cyan-500/50 focus:ring-2 focus:ring-cyan-500/20'

export default function BookingBottomSheet({
  performer,
  profile,
  initialBlocks,
  selectedDate,
  selectedPackage = null,
  onClose,
  onChangeDate,
  onGoToInquiries,
}: BookingBottomSheetProps) {
  const isClient = profile?.role === 'client'
  const eventDate = selectedDate
  const [startTime, setStartTime] = useState('21:00')
  const [duration, setDuration] = useState<string>(
    selectedPackage?.duration || (isClient ? 'Cijelo veče' : '2-3 sata'),
  )
  const [locationCity, setLocationCity] = useState(profile?.city || performer.city || '')
  const [venueName, setVenueName] = useState(isClient ? '' : profile?.full_name || '')
  const [offeredPrice, setOfferedPrice] = useState(
    selectedPackage != null
      ? String(selectedPackage.price)
      : performer.startingPrice != null
        ? String(performer.startingPrice)
        : '',
  )
  const [message, setMessage] = useState('')

  const [checkedDate, setCheckedDate] = useState<string | null>(null)
  const [liveDateStatus, setLiveDateStatus] = useState<CalendarBlockStatus | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)

  // Provjera dostupnosti datuma u calendar_blocks
  useEffect(() => {
    if (!eventDate || performer.isDemo) return

    let cancelled = false

    supabase
      .from('calendar_blocks')
      .select('status')
      .eq('performer_id', performer.id)
      .eq('event_date', eventDate)
      .then(({ data, error: queryErr }) => {
        if (cancelled) return
        if (queryErr) {
          const fallback = initialBlocks.find((b) => b.event_date === eventDate)
          setLiveDateStatus(fallback?.status ?? null)
        } else {
          const hasBooked = (data ?? []).some((row) => row.status === 'booked')
          const hasPending = (data ?? []).some((row) => row.status === 'pending')
          setLiveDateStatus(hasBooked ? 'booked' : hasPending ? 'pending' : null)
        }
        setCheckedDate(eventDate)
      })

    return () => {
      cancelled = true
    }
  }, [eventDate, performer.id, performer.isDemo, initialBlocks])

  const checkingDate = !performer.isDemo && Boolean(eventDate) && checkedDate !== eventDate
  const dateStatus: CalendarBlockStatus | null = !eventDate
    ? null
    : performer.isDemo
      ? (initialBlocks.find((b) => b.event_date === eventDate)?.status ?? null)
      : checkedDate === eventDate
        ? liveDateStatus
        : null

  const appInquiriesUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/#/inquiries` : 'https://svirka.app/#/inquiries'
  const reminderMessage = buildBookingReminderMessage({
    performerName: performer.fullName,
    dateLabel: formatDateLong(eventDate),
    city: locationCity.trim() || performer.city,
    appUrl: appInquiriesUrl,
  })
  const whatsappReminderUrl = buildWhatsAppUrl(performer.phoneWhatsapp, reminderMessage)
  const viberReminderUrl = buildViberUrl(performer.phoneWhatsapp)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!profile || (profile.role !== 'venue' && profile.role !== 'client')) return
    setError(null)

    if (performer.isDemo) {
      setError('Ovo je demo profil. Upite je moguće slati samo registrovanim izvođačima.')
      return
    }

    if (!eventDate) {
      setError('Izaberi datum svirke.')
      return
    }

    if (dateStatus === 'booked') {
      setError('Izvođač je već zauzet za izabrani datum. Izaberi drugi termin.')
      return
    }

    const trimmedCity = locationCity.trim()
    const trimmedVenue = venueName.trim()
    if (!trimmedCity || !trimmedVenue) {
      setError(
        isClient ? 'Vrsta proslave i grad su obavezni.' : 'Naziv lokala i grad su obavezni.',
      )
      return
    }

    const parsedPrice = offeredPrice.trim() ? Number(offeredPrice) : null
    if (parsedPrice !== null && (Number.isNaN(parsedPrice) || parsedPrice < 0)) {
      setError('Unesi ispravan iznos honorara.')
      return
    }

    setSubmitting(true)

    const { data: liveBlocks } = await supabase
      .from('calendar_blocks')
      .select('status')
      .eq('performer_id', performer.id)
      .eq('event_date', eventDate)

    if ((liveBlocks ?? []).some((b) => b.status === 'booked')) {
      setLiveDateStatus('booked')
      setCheckedDate(eventDate)
      setError('Izvođač je u međuvremenu zauzeo ovaj datum. Izaberi drugi termin.')
      setSubmitting(false)
      return
    }

    const formattedTime = startTime
      ? startTime.length === 5
        ? `${startTime}:00`
        : startTime
      : null

    const trimmedMessage = message.trim()
    const metaTags = [
      selectedPackage ? `[Paket: ${selectedPackage.name}]` : '',
      duration ? `[Trajanje: ${duration}]` : '',
    ]
      .filter(Boolean)
      .join(' ')
    const finalMessage = metaTags
      ? trimmedMessage
        ? `${metaTags} ${trimmedMessage}`
        : metaTags
      : trimmedMessage || null

    const { error: insertError } = await supabase.from('bookings').insert({
      venue_id: profile.id,
      performer_id: performer.id,
      event_date: eventDate,
      start_time: formattedTime,
      location_city: trimmedCity,
      venue_name_snapshot: trimmedVenue,
      offered_price: parsedPrice !== null ? Math.round(parsedPrice) : null,
      message: finalMessage,
      status: 'pending',
    })

    if (insertError) {
      setError(`Greška pri slanju upita: ${insertError.message}`)
      setSubmitting(false)
      return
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-sheet-title"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 360 }}
        className="relative max-h-[90vh] w-full max-w-[480px] overflow-y-auto rounded-t-3xl border border-white/[0.08] bg-[#0F141F]/95 p-5 pb-8 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_-20px_60px_rgba(0,0,0,0.85)] backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle */}
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/15" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Zatvori"
          className="absolute right-4 top-4 rounded-full border border-white/[0.08] bg-white/[0.04] p-1.5 text-white/65 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        {/* Prikaz ako je korisnik izvođač */}
        {profile?.role === 'performer' ? (
          <div className="py-2">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-cyan-500/35 bg-cyan-500/15">
              <AlertTriangle className="h-6 w-6 text-cyan-400" />
            </div>
            <h2 id="booking-sheet-title" className="text-lg font-bold">
              Upite mogu slati lokali i privatna lica
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-white/65">
              Prijavljen si sa nalogom izvođača (<strong className="text-white">{profile.full_name}</strong>).
              Slanje upita za svirke dostupno je nalozima lokala, klubova i privatnih organizatora.
            </p>
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={onClose}
              className="mt-5 w-full rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
            >
              Razumijem
            </motion.button>
          </div>
        ) : submitted ? (
          /* Animirana potvrda nakon slanja upita (pathLength: 0 -> 1 + spring) */
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="py-3 text-center"
          >
            <AnimatedCheckmark size={68} tone="emerald" className="mb-4" />
            <h2 id="booking-sheet-title" className="text-xl font-bold">
              Upit je uspješno poslat!
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-white/65 tabular-nums">
              Tvoj upit za <strong className="text-white">{performer.fullName}</strong> (
              {formatDateLong(eventDate)}
              {startTime ? ` u ${startTime}` : ''}) čeka odgovor izvođača. Čim prihvati, dobićeš
              direktan WhatsApp / Viber kontakt u tabu Upiti.
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={onGoToInquiries}
                className="w-full rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
              >
                Pogledaj moje upite
              </motion.button>

              {whatsappReminderUrl && (
                <div className="flex items-center gap-2">
                  <a
                    href={whatsappReminderUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#25D366]/40 bg-[#25D366]/15 py-3 text-sm font-semibold text-[#4ADE80] transition hover:bg-[#25D366]/25 active:scale-[0.98]"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" />
                    Pošalji podsjetnik na WhatsApp
                  </a>
                  {viberReminderUrl && (
                    <a
                      href={viberReminderUrl}
                      aria-label="Pošalji podsjetnik na Viber"
                      title="Viber"
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#7360F2]/45 bg-[#7360F2]/20 text-[#A78BFA] transition hover:bg-[#7360F2]/35 active:scale-95"
                    >
                      <Phone className="h-4 w-4" />
                    </a>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] py-3 text-sm font-medium text-white/80 transition hover:bg-white/10"
              >
                Zatvori
              </button>
            </div>
          </motion.div>
        ) : (
          /* Forma za slanje upita (venue / client) */
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <h2 id="booking-sheet-title" className="text-lg font-bold">
                Pošalji upit za svirku
              </h2>
              <p className="mt-0.5 text-xs text-white/60">
                Izvođač: <span className="font-medium text-cyan-300">{performer.fullName}</span> ·{' '}
                {performer.city}
              </p>
            </div>

            {performer.isDemo && (
              <div className="flex items-start gap-2 rounded-xl border border-sky-400/35 bg-sky-500/10 p-3 text-xs text-sky-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Ovo je demo profil. Slanje stvarnih upita radi samo za registrovane izvođače iz
                  baze.
                </span>
              </div>
            )}

            {/* Izabrani datum (zaključan sa kalendara) */}
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-cyan-500/40 bg-cyan-500/10 px-3.5 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-500/35 bg-cyan-500/15 text-cyan-400">
                  <CalendarDays className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-white/60">Izabrani datum svirke</p>
                  <p className="truncate text-sm font-bold text-white tabular-nums">
                    {formatDateLong(eventDate)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onChangeDate}
                className="shrink-0 rounded-xl border border-white/[0.12] bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white transition hover:border-cyan-500/40 hover:bg-white/10 active:scale-[0.97]"
              >
                Promijeni datum
              </button>
            </div>

            {selectedPackage && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-cyan-500/35 bg-cyan-500/10 px-3 py-2 text-xs">
                <span className="flex min-w-0 items-center gap-1.5 font-medium text-cyan-200">
                  <Package className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                  <span className="truncate">Paket: {selectedPackage.name}</span>
                </span>
                <span className="shrink-0 font-bold text-cyan-300 tabular-nums">
                  {selectedPackage.price} €
                </span>
              </div>
            )}

            {/* Vrijeme početka */}
            <label className="block">
              <span className="mb-1 flex items-center gap-1.5 text-xs text-white/60">
                <Clock className="h-3.5 w-3.5 text-cyan-400" /> Vrijeme početka
              </span>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className={`${INPUT_CLASS} tabular-nums [color-scheme:dark]`}
              />
            </label>

            {/* Trajanje nastupa */}
            <div>
              <span className="mb-1.5 flex items-center gap-1.5 text-xs text-white/60">
                <Clock className="h-3.5 w-3.5 text-cyan-400" /> Trajanje nastupa
              </span>
              <div className="flex flex-wrap gap-1.5">
                {DURATION_OPTIONS.map((opt) => {
                  const active = duration === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setDuration((prev) => (prev === opt.value ? '' : opt.value))}
                      className={`rounded-full border px-3 py-1.5 text-xs transition active:scale-[0.97] ${
                        active
                          ? 'border-cyan-400/60 bg-gradient-to-r from-cyan-400 to-blue-600 font-semibold text-slate-950 shadow-md shadow-cyan-500/20'
                          : 'border-white/[0.08] bg-white/[0.04] font-medium text-white/75 hover:bg-white/[0.08]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Status zauzetosti za izabrani datum */}
            {checkingDate ? (
              <p className="flex items-center gap-1.5 text-xs text-white/50">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" /> Provjeravamo kalendar izvođača...
              </p>
            ) : dateStatus === 'booked' ? (
              <p className="flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-400 tabular-nums">
                <AlertCircle className="h-4 w-4 shrink-0" />
                Izvođač je već zauzet dana {formatDateLong(eventDate)}. Izaberi drugi datum.
              </p>
            ) : dateStatus === 'pending' ? (
              <p className="flex items-center gap-2 rounded-xl border border-sky-400/35 bg-sky-500/15 px-3 py-2 text-xs font-medium text-sky-300 tabular-nums">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                Za {formatDateLong(eventDate)} već postoje pregovori, ali i dalje možeš poslati upit.
              </p>
            ) : (
              eventDate && (
                <p className="flex items-center gap-1.5 text-xs text-emerald-400 tabular-nums">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Izvođač je slobodan dana {formatDateLong(eventDate)}.
                </p>
              )
            )}

            {/* Naziv lokala / vrsta proslave i grad */}
            {isClient ? (
              <div className="space-y-3">
                <div>
                  <span className="mb-1.5 flex items-center gap-1.5 text-xs text-white/60">
                    <PartyPopper className="h-3.5 w-3.5 text-cyan-400" /> Vrsta proslave / povod *
                  </span>
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {OCCASION_PRESETS.map((preset) => {
                      const active = venueName === preset
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setVenueName(preset)}
                          className={`rounded-full border px-3 py-1.5 text-xs transition active:scale-[0.97] ${
                            active
                              ? 'border-cyan-400/60 bg-gradient-to-r from-cyan-400 to-blue-600 font-semibold text-slate-950 shadow-md shadow-cyan-500/20'
                              : 'border-white/[0.08] bg-white/[0.04] font-medium text-white/75 hover:bg-white/[0.08]'
                          }`}
                        >
                          {preset}
                        </button>
                      )
                    })}
                  </div>
                  <input
                    type="text"
                    required
                    value={venueName}
                    onChange={(e) => setVenueName(e.target.value)}
                    placeholder="npr. Svadba, 30. rođendan, privatna žurka..."
                    className={INPUT_CLASS}
                  />
                </div>

                <label className="block">
                  <span className="mb-1 flex items-center gap-1.5 text-xs text-white/60">
                    <MapPin className="h-3.5 w-3.5 text-cyan-400" /> Grad *
                  </span>
                  <input
                    type="text"
                    required
                    value={locationCity}
                    onChange={(e) => setLocationCity(e.target.value)}
                    placeholder="npr. Beograd"
                    className={INPUT_CLASS}
                  />
                </label>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="mb-1 flex items-center gap-1.5 text-xs text-white/60">
                    <Building2 className="h-3.5 w-3.5 text-cyan-400" /> Naziv lokala *
                  </span>
                  <input
                    type="text"
                    required
                    value={venueName}
                    onChange={(e) => setVenueName(e.target.value)}
                    placeholder="npr. Club Velvet"
                    className={INPUT_CLASS}
                  />
                </label>

                <label className="block">
                  <span className="mb-1 flex items-center gap-1.5 text-xs text-white/60">
                    <MapPin className="h-3.5 w-3.5 text-cyan-400" /> Grad *
                  </span>
                  <input
                    type="text"
                    required
                    value={locationCity}
                    onChange={(e) => setLocationCity(e.target.value)}
                    placeholder="npr. Beograd"
                    className={INPUT_CLASS}
                  />
                </label>
              </div>
            )}

            {/* Ponuđeni honorar */}
            <label className="block">
              <span className="mb-1 flex items-center gap-1.5 text-xs text-white/60">
                <Banknote className="h-3.5 w-3.5 text-cyan-400" /> Ponuđeni honorar (€)
              </span>
              <input
                type="number"
                min={0}
                step={10}
                inputMode="numeric"
                value={offeredPrice}
                onChange={(e) => setOfferedPrice(e.target.value)}
                placeholder={
                  performer.startingPrice != null
                    ? `Preporučeno od ${performer.startingPrice} €`
                    : 'npr. 250'
                }
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </label>

            {/* Poruka */}
            <label className="block">
              <span className="mb-1 flex items-center gap-1.5 text-xs text-white/60">
                <MessageSquare className="h-3.5 w-3.5 text-cyan-400" /> Kratka poruka / detalji
              </span>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  isClient
                    ? 'npr. Broj gostiju, lokacija proslave, trajanje svirke, željene pjesme...'
                    : 'npr. Trajanje svirke, ozvučenje u lokalu, vrsta publike...'
                }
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
              disabled={submitting || checkingDate || dateStatus === 'booked' || performer.isDemo}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-600 py-3.5 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Pošalji upit
            </motion.button>
          </form>
        )}
      </motion.div>
    </motion.div>
  )
}
