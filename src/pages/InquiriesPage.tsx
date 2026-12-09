import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import {
  Banknote,
  Building2,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Inbox,
  Loader2,
  LogIn,
  MapPin,
  MessageCircle,
  PartyPopper,
  Phone,
  Radio,
  Send,
  Sparkles,
  Star,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { formatDateLong, todayISO } from '../lib/dates'
import { downloadBookingICS } from '../lib/calendarExport'
import {
  buildBookingConfirmMessage,
  buildViberUrl,
  buildWhatsAppUrl,
  formatTimeShort,
} from '../lib/messaging'
import { navigate, performerPath } from '../lib/router'
import type { Booking, BookingStatus, Profile, PublicGig, Review, UserRole } from '../types/database'

const SPRING_TRANSITION = { type: 'spring' as const, stiffness: 400, damping: 30 }

async function fetchBookingsData(
  profileId: string,
  role: UserRole,
): Promise<{
  rows: Booking[]
  counterparts: Map<string, Profile>
  reviewsByBooking: Map<string, Review>
  error: string | null
}> {
  const filterCol = role === 'performer' ? 'performer_id' : 'venue_id'
  const { data, error: queryError } = await supabase
    .from('bookings')
    .select('*')
    .eq(filterCol, profileId)
    .order('created_at', { ascending: false })

  if (queryError) {
    return {
      rows: [],
      counterparts: new Map(),
      reviewsByBooking: new Map(),
      error: `Greška pri učitavanju upita: ${queryError.message}`,
    }
  }

  const rows = data ?? []
  const counterpartIds = Array.from(
    new Set(rows.map((b) => (role === 'performer' ? b.venue_id : b.performer_id))),
  )
  const bookingIds = rows.map((b) => b.id)
  const map = new Map<string, Profile>()
  const reviewsByBooking = new Map<string, Review>()

  const [profilesRes, reviewsRes] = await Promise.all([
    counterpartIds.length > 0
      ? supabase.from('profiles').select('*').in('id', counterpartIds)
      : Promise.resolve({ data: null }),
    bookingIds.length > 0
      ? supabase.from('reviews').select('*').in('booking_id', bookingIds)
      : Promise.resolve({ data: null }),
  ])

  for (const p of profilesRes.data ?? []) {
    map.set(p.id, p)
  }
  for (const r of reviewsRes.data ?? []) {
    reviewsByBooking.set(r.booking_id, r)
  }

  return { rows, counterparts: map, reviewsByBooking, error: null }
}

interface InquiriesPageProps {
  onRequireAuth: () => void
}

type FilterTab = 'all' | 'pending' | 'accepted' | 'declined'

const STATUS_META: Record<BookingStatus, { label: string; badgeClass: string }> = {
  pending: {
    label: 'Na čekanju',
    badgeClass: 'border-sky-400/35 bg-sky-500/15 text-sky-300',
  },
  accepted: {
    label: 'Prihvaćeno',
    badgeClass: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400',
  },
  declined: {
    label: 'Odbijeno',
    badgeClass: 'border-rose-500/35 bg-rose-500/15 text-rose-400',
  },
  cancelled: {
    label: 'Otkazano',
    badgeClass: 'border-slate-500/30 bg-slate-500/15 text-slate-400',
  },
}

const FILTER_TABS: { id: FilterTab; label: string }[] = [
  { id: 'all', label: 'Svi' },
  { id: 'pending', label: 'Na čekanju' },
  { id: 'accepted', label: 'Prihvaćeno' },
  { id: 'declined', label: 'Odbijeno' },
]

export default function InquiriesPage({ onRequireAuth }: InquiriesPageProps) {
  const { user, profile } = useAuth()
  const [today] = useState(todayISO)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [counterparts, setCounterparts] = useState<Map<string, Profile>>(new Map())
  const [reviewsByBooking, setReviewsByBooking] = useState<Map<string, Review>>(new Map())
  const [loadedKey, setLoadedKey] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<FilterTab>('all')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null)
  const [reviewingBookingId, setReviewingBookingId] = useState<string | null>(null)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)
  const [justAcceptedId, setJustAcceptedId] = useState<string | null>(null)
  const [publishingGigId, setPublishingGigId] = useState<string | null>(null)
  const [publishedGigIds, setPublishedGigIds] = useState<Set<string>>(() => new Set())
  const [realtimeLive, setRealtimeLive] = useState(false)

  const role = profile?.role ?? null
  const isPerformer = role === 'performer'
  const isOrganizer = role === 'venue' || role === 'client'
  const profileId = profile?.id ?? null
  const activeKey = profileId && role ? `${role}:${profileId}` : null
  const loading = Boolean(activeKey) && loadedKey !== activeKey

  const applyResult = useCallback(
    (
      key: string,
      res: {
        rows: Booking[]
        counterparts: Map<string, Profile>
        reviewsByBooking: Map<string, Review>
        error: string | null
      },
    ) => {
      if (res.error) {
        setError(res.error)
      } else {
        setBookings(res.rows)
        setCounterparts(res.counterparts)
        setReviewsByBooking(res.reviewsByBooking)
        setError(null)
      }
      setLoadedKey(key)
    },
    [],
  )

  // Inicijalno učitavanje + Supabase Realtime pretplata na bookings
  useEffect(() => {
    if (!profileId || !role || !activeKey) return

    let cancelled = false
    fetchBookingsData(profileId, role).then((res) => {
      if (!cancelled) applyResult(activeKey, res)
    })

    const filterCol = role === 'performer' ? 'performer_id' : 'venue_id'
    const channel = supabase
      .channel(`bookings-live:${activeKey}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bookings',
          filter: `${filterCol}=eq.${profileId}`,
        },
        () => {
          fetchBookingsData(profileId, role).then((res) => {
            if (!cancelled) applyResult(activeKey, res)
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
  }, [profileId, role, activeKey, applyResult])

  async function handleAccept(booking: Booking) {
    if (!profileId || role !== 'performer' || busyId) return
    setBusyId(booking.id)
    setError(null)

    const { error: updateError } = await supabase
      .from('bookings')
      .update({ status: 'accepted' })
      .eq('id', booking.id)
      .eq('performer_id', profileId)

    if (updateError) {
      setError(`Nije moguće prihvatiti upit: ${updateError.message}`)
      setBusyId(null)
      return
    }

    const { error: blockError } = await supabase.from('calendar_blocks').insert({
      performer_id: profileId,
      event_date: booking.event_date,
      status: 'booked',
      venue_name: booking.venue_name_snapshot,
      booking_id: booking.id,
    })

    if (blockError) {
      const { data: existingBlock } = await supabase
        .from('calendar_blocks')
        .select('id')
        .eq('performer_id', profileId)
        .eq('event_date', booking.event_date)
        .maybeSingle()

      if (existingBlock) {
        await supabase
          .from('calendar_blocks')
          .update({
            status: 'booked',
            venue_name: booking.venue_name_snapshot,
            booking_id: booking.id,
          })
          .eq('id', existingBlock.id)
          .eq('performer_id', profileId)
      }
    }

    setBookings((prev) =>
      prev.map((b) => (b.id === booking.id ? { ...b, status: 'accepted' } : b)),
    )
    setJustAcceptedId(booking.id)
    setBusyId(null)
  }

  async function handleDecline(booking: Booking) {
    if (!profileId || role !== 'performer' || busyId) return
    setBusyId(booking.id)
    setError(null)

    const { error: updateError } = await supabase
      .from('bookings')
      .update({ status: 'declined' })
      .eq('id', booking.id)
      .eq('performer_id', profileId)

    if (updateError) {
      setError(`Nije moguće odbiti upit: ${updateError.message}`)
    } else {
      setBookings((prev) =>
        prev.map((b) => (b.id === booking.id ? { ...b, status: 'declined' } : b)),
      )
    }
    setBusyId(null)
  }

  async function handleCancel(booking: Booking) {
    if (!profileId || !isOrganizer || busyId) return
    setBusyId(booking.id)
    setError(null)

    const { error: updateError } = await supabase
      .from('bookings')
      .update({ status: 'cancelled' })
      .eq('id', booking.id)
      .eq('venue_id', profileId)

    if (updateError) {
      setError(`Nije moguće otkazati upit: ${updateError.message}`)
    } else {
      setBookings((prev) =>
        prev.map((b) => (b.id === booking.id ? { ...b, status: 'cancelled' } : b)),
      )
    }
    setConfirmCancelId(null)
    setBusyId(null)
  }

  async function handleSubmitReview(booking: Booking) {
    if (!profileId || !isOrganizer || submittingReview) return
    setSubmittingReview(true)
    setError(null)

    const { data, error: insertError } = await supabase
      .from('reviews')
      .insert({
        booking_id: booking.id,
        performer_id: booking.performer_id,
        venue_id: profileId,
        rating: reviewRating,
        comment: reviewComment.trim() || null,
      })
      .select('*')
      .single()

    if (insertError) {
      setError(`Nije moguće poslati recenziju: ${insertError.message}`)
    } else if (data) {
      setReviewsByBooking((prev) => {
        const next = new Map(prev)
        next.set(booking.id, data)
        return next
      })
      setReviewingBookingId(null)
      setReviewRating(5)
      setReviewComment('')
    }
    setSubmittingReview(false)
  }

  async function handlePublishToProfile(booking: Booking) {
    if (!profileId || role !== 'performer' || publishingGigId) return
    setPublishingGigId(booking.id)
    setError(null)

    const { data: details, error: fetchErr } = await supabase
      .from('performer_details')
      .select('public_gigs')
      .eq('performer_id', profileId)
      .maybeSingle()

    if (fetchErr) {
      setError(`Nije moguće učitati javne nastupe: ${fetchErr.message}`)
      setPublishingGigId(null)
      return
    }

    const existing: PublicGig[] = Array.isArray(details?.public_gigs) ? details.public_gigs : []
    const gigId = `booking-${booking.id}`
    const alreadyExists = existing.some(
      (g) =>
        g.id === gigId ||
        (g.date === booking.event_date &&
          g.venue_name.toLowerCase() === booking.venue_name_snapshot.toLowerCase()),
    )

    const nextGigs: PublicGig[] = alreadyExists
      ? existing
      : [
          ...existing,
          {
            id: gigId,
            date: booking.event_date,
            venue_name: booking.venue_name_snapshot,
            city: booking.location_city,
          },
        ].sort((a, b) => a.date.localeCompare(b.date))

    const { error: upsertErr } = await supabase
      .from('performer_details')
      .upsert(
        {
          performer_id: profileId,
          public_gigs: nextGigs,
        },
        { onConflict: 'performer_id' },
      )

    if (upsertErr) {
      setError(`Nije moguće dodati u javne nastupe: ${upsertErr.message}`)
    } else {
      setPublishedGigIds((prev) => new Set(prev).add(booking.id))
    }
    setPublishingGigId(null)
  }

  const filteredBookings = useMemo(() => {
    if (filter === 'all') return bookings
    return bookings.filter((b) => b.status === filter)
  }, [bookings, filter])

  const pendingCount = useMemo(
    () => bookings.filter((b) => b.status === 'pending').length,
    [bookings],
  )

  // Gost prikaz
  if (!user || !profile) {
    return (
      <div className="p-4">
        <h1 className="mb-4 text-2xl font-bold">Upiti</h1>
        <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-6 text-center shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-cyan-500/35 bg-cyan-500/15">
            <Inbox className="h-6 w-6 text-cyan-400" />
          </div>
          <h2 className="text-lg font-semibold">Prijavi se za pregled upita</h2>
          <p className="text-sm text-white/60">
            Prati poslate i pristigle upite za svirke uživo i poveži se direktno preko WhatsApp-a
            ili Viber-a.
          </p>
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={onRequireAuth}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
          >
            <LogIn className="h-4 w-4" /> Prijavi se
          </motion.button>
        </div>
      </div>
    )
  }

  return (
    <div>
      {/* Sticky zaglavlje */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#070A10]/80 px-4 pb-3 pt-4 backdrop-blur-xl md:top-16 md:px-0">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold">
              {role === 'performer' ? 'Pristigli upiti' : 'Moji upiti'}
            </h1>
            <p className="text-xs text-white/55">
              {role === 'performer'
                ? 'Prihvati svirku da automatski blokiraš datum u kalendaru'
                : 'Prati statuse poslatih upita u realnom vremenu'}
            </p>
          </div>
          {realtimeLive && (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-400">
              <Radio className="h-3 w-3 animate-pulse" /> Uživo
            </span>
          )}
        </div>

        {/* Klizeći filteri statusa sa layoutId */}
        <div className="no-scrollbar -mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 md:mx-0 md:px-0">
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.id
            const showBadge = tab.id === 'pending' && pendingCount > 0
            return (
              <motion.button
                key={tab.id}
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setFilter(tab.id)}
                className={`relative flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs transition-colors ${
                  active ? 'font-semibold text-slate-950' : 'font-medium text-white/65 hover:text-white'
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="inquiries-filter-tab-pill"
                    transition={SPRING_TRANSITION}
                    className={`absolute inset-0 rounded-full shadow-lg ${
                      isPerformer
                        ? 'bg-gradient-to-r from-amber-400 to-orange-500 shadow-amber-500/20'
                        : 'bg-gradient-to-r from-cyan-400 to-blue-600 shadow-cyan-500/20'
                    }`}
                  />
                ) : (
                  <span className="absolute inset-0 rounded-full border border-white/[0.08] bg-white/[0.04]" />
                )}
                <span className="relative z-10">{tab.label}</span>
                {showBadge && (
                  <span
                    className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                      active
                        ? 'bg-slate-950/20 text-slate-950'
                        : isPerformer
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-cyan-500/20 text-cyan-300'
                    }`}
                  >
                    {pendingCount}
                  </span>
                )}
              </motion.button>
            )
          })}
        </div>
      </header>

      <div className="space-y-3 p-4 md:px-0">
        {error && (
          <p className="rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-400">
            {error}
          </p>
        )}

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2
              className={`h-8 w-8 animate-spin ${isPerformer ? 'text-amber-400' : 'text-cyan-400'}`}
            />
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 px-6 py-14 text-center shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
            <Inbox
              className={`h-10 w-10 ${isPerformer ? 'text-amber-400/50' : 'text-cyan-400/50'}`}
            />
            <p className="text-sm font-medium text-white/80">
              {filter === 'all'
                ? role === 'performer'
                  ? 'Još uvijek nema pristiglih upita.'
                  : 'Još nisi poslao nijedan upit.'
                : 'Nema upita u ovoj kategoriji.'}
            </p>
            <p className="text-xs text-white/50">
              {role === 'performer'
                ? 'Čim neki lokal ili organizator pošalje upit, pojaviće se ovdje automatski.'
                : 'Istraži izvođače i pošalji prvi upit za svirku.'}
            </p>
            {isOrganizer && filter === 'all' && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => navigate('/')}
                className="mt-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 px-4 py-2 text-xs font-semibold text-slate-950 shadow-lg shadow-cyan-500/20"
              >
                Istraži izvođače
              </motion.button>
            )}
          </div>
        ) : (
          filteredBookings.map((booking) => {
            const statusMeta = STATUS_META[booking.status]
            const counterpartId =
              role === 'performer' ? booking.venue_id : booking.performer_id
            const counterpart = counterparts.get(counterpartId)
            const timeShort = formatTimeShort(booking.start_time)
            const dateLabel = formatDateLong(booking.event_date)
            const isBusy = busyId === booking.id
            const wasJustAccepted = justAcceptedId === booking.id

            const confirmMsg = buildBookingConfirmMessage({
              role: role ?? 'venue',
              counterpartRole: counterpart?.role,
              venueName: booking.venue_name_snapshot,
              performerName: isOrganizer ? counterpart?.full_name : undefined,
              dateLabel,
              startTime: booking.start_time,
            })
            const waUrl = buildWhatsAppUrl(counterpart?.phone_whatsapp, confirmMsg)
            const viberUrl = buildViberUrl(counterpart?.phone_whatsapp)

            return (
              <article
                key={booking.id}
                className={`space-y-3 rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl transition-colors ${
                  isPerformer ? 'hover:border-amber-500/30' : 'hover:border-cyan-500/30'
                }`}
              >
                {/* Gornji red: naslov + status badge */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    {role === 'performer' ? (
                      <h2 className="flex items-center gap-1.5 truncate text-base font-bold">
                        {counterpart?.role === 'client' ? (
                          <PartyPopper className="h-4 w-4 shrink-0 text-amber-400" />
                        ) : (
                          <Building2 className="h-4 w-4 shrink-0 text-amber-400" />
                        )}
                        <span className="truncate">{booking.venue_name_snapshot}</span>
                      </h2>
                    ) : (
                      <button
                        type="button"
                        onClick={() => navigate(performerPath(booking.performer_id))}
                        className="group flex items-center gap-1.5 text-left text-base font-bold transition-colors hover:text-cyan-400"
                      >
                        <span className="truncate">
                          {counterpart?.full_name ?? 'Izvođač'}
                        </span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-white/40 group-hover:text-cyan-400" />
                      </button>
                    )}

                    <p className="mt-0.5 flex items-center gap-1 text-xs text-white/60">
                      <MapPin
                        className={`h-3.5 w-3.5 shrink-0 ${isPerformer ? 'text-amber-400/80' : 'text-cyan-400/80'}`}
                      />
                      {booking.location_city}
                      {role === 'performer' && counterpart?.role === 'client' && counterpart.full_name && (
                        <> · {counterpart.full_name}</>
                      )}
                      {isOrganizer && <> · {booking.venue_name_snapshot}</>}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${statusMeta.badgeClass}`}
                  >
                    {statusMeta.label}
                  </span>
                </div>

                {/* Detalji: datum, satnica, honorar */}
                <div className="flex flex-wrap gap-2 text-xs tabular-nums">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-white/85">
                    <CalendarDays
                      className={`h-3.5 w-3.5 ${isPerformer ? 'text-amber-400' : 'text-cyan-400'}`}
                    />
                    {dateLabel}
                  </span>
                  {timeShort && (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-white/85">
                      <Clock className="h-3.5 w-3.5 text-white/50" />
                      {timeShort}h
                    </span>
                  )}
                  {booking.offered_price != null && (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-semibold ${
                        isPerformer
                          ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                          : 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300'
                      }`}
                    >
                      <Banknote
                        className={`h-3.5 w-3.5 ${isPerformer ? 'text-amber-400' : 'text-cyan-400'}`}
                      />
                      {booking.offered_price} €
                    </span>
                  )}
                </div>

                {/* Poruka */}
                {booking.message && (
                  <p className="rounded-xl border border-white/[0.06] bg-[#070A10]/75 px-3 py-2 text-xs leading-relaxed text-white/75">
                    “{booking.message}”
                  </p>
                )}

                {/* Akcije za izvođača na pending upitu */}
                {role === 'performer' && booking.status === 'pending' && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      disabled={isBusy}
                      onClick={() => void handleAccept(booking)}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-2.5 text-xs font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {isBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Check className="h-4 w-4" />
                      )}
                      Prihvati svirku
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      disabled={isBusy}
                      onClick={() => void handleDecline(booking)}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/15 py-2.5 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/25 disabled:opacity-50"
                    >
                      <X className="h-4 w-4" />
                      Odbij
                    </motion.button>
                  </div>
                )}

                {/* Akcije za organizatora na pending upitu: Otkaži upit */}
                {isOrganizer && booking.status === 'pending' && (
                  <div className="pt-1">
                    {confirmCancelId === booking.id ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2">
                        <span className="text-xs font-medium text-rose-300">
                          Sigurno želiš otkazati ovaj upit?
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmCancelId(null)}
                            className="rounded-lg border border-white/[0.1] bg-white/[0.06] px-2.5 py-1.5 text-[11px] font-semibold text-white/80 transition hover:bg-white/10"
                          >
                            Odustani
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleCancel(booking)}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-500 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-rose-400 disabled:opacity-50"
                          >
                            {isBusy && <Loader2 className="h-3 w-3 animate-spin" />}
                            Da, otkaži
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmCancelId(booking.id)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.04] py-2 text-xs font-semibold text-white/70 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-400 active:scale-[0.98] disabled:opacity-50"
                      >
                        <X className="h-3.5 w-3.5" />
                        Otkaži upit
                      </button>
                    )}
                  </div>
                )}

                {/* Kontakt panel za prihvaćenu svirku */}
                {booking.status === 'accepted' && (
                  <div className="space-y-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                    <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      {wasJustAccepted
                        ? `Svirka prihvaćena i datum je blokiran u kalendaru! Kontaktiraj ${counterpart?.role === 'client' ? 'organizatora' : 'lokal'}:`
                        : role === 'performer'
                          ? `Datum je blokiran u kalendaru. Kontaktiraj ${counterpart?.role === 'client' ? 'organizatora' : 'lokal'}:`
                          : 'Izvođač je prihvatio svirku! Kontaktiraj izvođača:'}
                    </p>

                    {waUrl || viberUrl ? (
                      <div className="grid grid-cols-2 gap-2">
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-center gap-1.5 rounded-xl bg-[#25D366] py-2.5 text-xs font-semibold text-slate-950 transition active:scale-[0.98]"
                          >
                            <MessageCircle className="h-4 w-4" />
                            WhatsApp
                          </a>
                        )}
                        {viberUrl && (
                          <a
                            href={viberUrl}
                            className="flex items-center justify-center gap-1.5 rounded-xl bg-[#7360F2] py-2.5 text-xs font-semibold text-white transition active:scale-[0.98]"
                          >
                            <Phone className="h-4 w-4" />
                            Viber
                          </a>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-white/60">
                        {role === 'performer'
                          ? counterpart?.role === 'client'
                            ? 'Organizator nije unio WhatsApp / Viber broj telefona.'
                            : 'Lokal nije unio WhatsApp / Viber broj telefona.'
                          : 'Izvođač nije unio WhatsApp / Viber broj telefona.'}
                      </p>
                    )}

                    <div className={role === 'performer' ? 'grid grid-cols-1 gap-2 sm:grid-cols-2' : ''}>
                      <button
                        type="button"
                        onClick={() =>
                          downloadBookingICS({
                            id: booking.id,
                            eventDate: booking.event_date,
                            startTime: booking.start_time,
                            titleName:
                              role === 'performer'
                                ? booking.venue_name_snapshot
                                : (counterpart?.full_name ?? 'Izvođač'),
                            location: booking.location_city,
                            offeredPrice: booking.offered_price,
                            contactPhone: counterpart?.phone_whatsapp,
                            message: booking.message,
                          })
                        }
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#0F141F]/90 py-2 text-xs font-semibold text-white/90 transition hover:border-cyan-500/45 hover:text-white active:scale-[0.98]"
                      >
                        <CalendarPlus className="h-4 w-4 text-cyan-400" />
                        Dodaj u kalendar
                      </button>

                      {role === 'performer' && (
                        <button
                          type="button"
                          disabled={
                            publishingGigId === booking.id || publishedGigIds.has(booking.id)
                          }
                          onClick={() => void handlePublishToProfile(booking)}
                          className={`flex w-full items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition active:scale-[0.98] disabled:cursor-default ${
                            publishedGigIds.has(booking.id)
                              ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-400'
                              : 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20'
                          }`}
                        >
                          {publishingGigId === booking.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : publishedGigIds.has(booking.id) ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : (
                            <Sparkles className="h-4 w-4" />
                          )}
                          {publishedGigIds.has(booking.id)
                            ? 'Dodato u javne nastupe'
                            : 'Prikaži na profilu'}
                        </button>
                      )}
                    </div>

                    {/* Verifikovana recenzija nakon završenog nastupa (za organizatore) */}
                    {isOrganizer && booking.event_date <= today && (
                      <div className="pt-1">
                        {reviewsByBooking.has(booking.id) ? (
                          <div className="flex items-center justify-between gap-2 rounded-xl border border-cyan-500/35 bg-cyan-500/10 px-3 py-2 text-xs">
                            <span className="font-medium text-cyan-200">Tvoja recenzija:</span>
                            <span className="inline-flex items-center gap-0.5">
                              {Array.from({ length: 5 }, (_, idx) => (
                                <Star
                                  key={idx}
                                  className={`h-3.5 w-3.5 ${
                                    idx < (reviewsByBooking.get(booking.id)?.rating ?? 0)
                                      ? 'fill-cyan-400 text-cyan-400'
                                      : 'text-white/20'
                                  }`}
                                />
                              ))}
                            </span>
                          </div>
                        ) : reviewingBookingId === booking.id ? (
                          <div className="space-y-2.5 rounded-xl border border-cyan-500/40 bg-[#0F141F]/95 p-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-white">
                                Ocijeni nastup
                              </span>
                              <div className="flex items-center gap-1">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    key={star}
                                    type="button"
                                    onClick={() => setReviewRating(star)}
                                    aria-label={`Ocjena ${star}`}
                                    className="p-0.5 transition active:scale-90"
                                  >
                                    <Star
                                      className={`h-5 w-5 ${
                                        star <= reviewRating
                                          ? 'fill-cyan-400 text-cyan-400'
                                          : 'text-white/25 hover:text-cyan-300'
                                      }`}
                                    />
                                  </button>
                                ))}
                              </div>
                            </div>
                            <textarea
                              rows={2}
                              maxLength={600}
                              value={reviewComment}
                              onChange={(e) => setReviewComment(e.target.value)}
                              placeholder="Kratak utisak o nastupu, atmosferi i profesionalnosti (opciono)..."
                              className="w-full resize-none rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-xs text-white outline-none transition placeholder:text-white/30 focus:border-cyan-500/50 focus:ring-2 focus:ring-cyan-500/20"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={submittingReview}
                                onClick={() => setReviewingBookingId(null)}
                                className="rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-xs font-semibold text-white/75 transition hover:bg-white/10"
                              >
                                Odustani
                              </button>
                              <button
                                type="button"
                                disabled={submittingReview}
                                onClick={() => void handleSubmitReview(booking)}
                                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 py-2 text-xs font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:opacity-50"
                              >
                                {submittingReview ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Send className="h-3.5 w-3.5" />
                                )}
                                Pošalji recenziju
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setReviewingBookingId(booking.id)
                              setReviewRating(5)
                              setReviewComment('')
                            }}
                            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/10 py-2 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/20 active:scale-[0.98]"
                          >
                            <Star className="h-3.5 w-3.5 fill-cyan-400 text-cyan-400" />
                            Ocijeni nastup
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </article>
            )
          })
        )}
      </div>
    </div>
  )
}
