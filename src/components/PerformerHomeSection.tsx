import { useCallback, useEffect, useState } from 'react'
import { motion } from 'motion/react'
import {
  AlertTriangle,
  ArrowRight,
  BadgePercent,
  Banknote,
  Building2,
  CalendarCheck2,
  CalendarDays,
  Loader2,
  MapPin,
  MessageCircle,
  Mic2,
  PartyPopper,
  Phone,
  Radio,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react'
import AudioEqualizer from './AudioEqualizer'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { fetchEmergencyGigsData, type EmergencyGigsFetchResult } from '../lib/emergencyGigs'
import { addDays, formatDateLong, toISODate } from '../lib/dates'
import { buildSosReplyMessage, buildViberUrl, buildWhatsAppUrl } from '../lib/messaging'
import { navigate } from '../lib/router'
import type { EmergencyGig, GigListingType, Profile } from '../types/database'

interface PerformerHomeSectionProps {
  onRequireAuth: () => void
  onOpenSosModal: (options: { showForm: boolean; listingType?: GigListingType }) => void
}

const INFO_CARDS = [
  {
    title: '0% provizije',
    description: 'Direktno dogovaranje preko aplikacije, WhatsAppa ili Vibera.',
    icon: BadgePercent,
    accentClass: 'border-amber-500/35 bg-amber-500/10 text-amber-400',
  },
  {
    title: 'Pametni kalendar',
    description: 'Klijenti odmah vide kad si slobodan.',
    icon: CalendarCheck2,
    accentClass: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400',
  },
  {
    title: 'Brze prijave',
    description: 'Javi se na otvorene svirke i hitne SOS zamjene.',
    icon: Zap,
    accentClass: 'border-orange-500/35 bg-orange-500/15 text-amber-300',
  },
] as const

const CARD_STAGGER = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
}

const CARD_ITEM = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] as const },
  },
}

export default function PerformerHomeSection({
  onRequireAuth,
  onOpenSosModal,
}: PerformerHomeSectionProps) {
  const { user, profile } = useAuth()
  const [gigs, setGigs] = useState<EmergencyGig[]>([])
  const [venues, setVenues] = useState<Map<string, Profile>>(new Map())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [realtimeLive, setRealtimeLive] = useState(false)
  const [tomorrowIso] = useState(() => toISODate(addDays(new Date(), 1)))

  const isPerformer = profile?.role === 'performer'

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
    let cancelled = false
    fetchEmergencyGigsData().then((res) => {
      if (!cancelled) applyResult(res)
    })

    const channel = supabase
      .channel('performer-home-sos-live')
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

  function handleHeroCta() {
    if (user && isPerformer) {
      navigate('/profile')
      return
    }
    if (!user) {
      try {
        sessionStorage.setItem('svirka:intendedRole', 'performer')
      } catch {
        // ignore storage errors
      }
      onRequireAuth()
      return
    }
    navigate('/profile')
  }

  return (
    <div className="space-y-5 p-4 pb-24 md:px-0 md:py-5 md:pb-16">
      {/* Hero kartica za izvođače */}
      <section className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#0F141F] via-[#0B111E] to-[#070A10] p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_18px_44px_rgba(0,0,0,0.5)] sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-amber-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-orange-500/12 blur-3xl"
        />

        <div className="relative space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1 text-[11px] font-semibold text-amber-300">
            <AudioEqualizer size="sm" tone="amber" />
            <span>Za bendove, pjevače i DJ-eve</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-bold leading-snug tracking-tight text-white sm:text-2xl">
              Popuni slobodne vikende i primaj direktne upite
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-white/65">
              Napravi profesionalni profil sa repertoarom, kalendarom i paketima nastupa za 2
              minuta.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={handleHeroCta}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110"
            >
              <Mic2 className="h-4 w-4" />
              <span>{isPerformer ? 'Otvori moj profil' : 'Kreiraj profil izvođača'}</span>
              <ArrowRight className="h-4 w-4" />
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => onOpenSosModal({ showForm: true, listingType: 'sos' })}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/15 px-4 py-3 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/25 sm:text-sm"
            >
              <AlertTriangle className="h-4 w-4 text-rose-400" />
              <span>Objavi da tražiš zamjenu (SOS)</span>
            </motion.button>
          </div>
        </div>
      </section>

      {/* 3 kompaktne info-kartice u redu (horizontalni grid) */}
      <motion.div
        variants={CARD_STAGGER}
        initial="hidden"
        animate="visible"
        className="no-scrollbar -mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0"
      >
        {INFO_CARDS.map(({ title, description, icon: Icon, accentClass }) => (
          <motion.div
            key={title}
            variants={CARD_ITEM}
            className="min-w-[220px] flex-1 snap-start rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-3.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl sm:min-w-0 sm:p-4"
          >
            <span
              className={`mb-2.5 inline-flex h-9 w-9 items-center justify-center rounded-xl border ${accentClass}`}
            >
              <Icon className="h-4.5 w-4.5" />
            </span>
            <h2 className="text-sm font-bold text-white">{title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-white/60">{description}</p>
          </motion.div>
        ))}
      </motion.div>

      {/* Aktivne otvorene svirke i SOS oglasi */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-white sm:text-lg">
              Aktivne svirke i SOS oglasi
            </h2>
            {realtimeLive && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                <Radio className="h-2.5 w-2.5 animate-pulse" /> Uživo
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onOpenSosModal({ showForm: false })}
            className="text-xs font-semibold text-amber-400 transition hover:text-amber-300"
          >
            Svi oglasi →
          </button>
        </div>

        {error && (
          <p className="rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-400">
            {error}
          </p>
        )}

        {loading ? (
          <div className="flex justify-center rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 py-14 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
            <Loader2 className="h-7 w-7 animate-spin text-amber-400" />
          </div>
        ) : gigs.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 px-5 py-12 text-center shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
              <Sparkles className="h-6 w-6" />
            </span>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-white">
                Trenutno nema aktivnih otvorenih svirki
              </p>
              <p className="max-w-sm text-xs leading-relaxed text-white/55">
                Novi oglasi lokala i privatnih organizatora pojaviće se ovdje automatski u realnom
                vremenu.
              </p>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => onOpenSosModal({ showForm: true, listingType: 'sos' })}
              className="mt-1 inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/15 px-4 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/25"
            >
              <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
              Objavi da tražiš zamjenu (SOS)
            </motion.button>
          </div>
        ) : (
          <motion.div
            variants={CARD_STAGGER}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 gap-3 md:grid-cols-2"
          >
            {gigs.map((gig) => {
              const venue = venues.get(gig.venue_id)
              const isTender = gig.listing_type === 'tender'
              const isClientGig = venue?.role === 'client'
              const isPerformerGig = venue?.role === 'performer'
              const isUrgentSos = !isTender && gig.event_date <= tomorrowIso
              const venueName =
                venue?.full_name ??
                (isPerformerGig ? 'Izvođač / Bend' : isClientGig ? 'Privatni organizator' : 'Lokal')
              const dateLabel = formatDateLong(gig.event_date)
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

              const eventBadge = isTender
                ? [gig.event_type || 'Proslava', gig.guest_count ? `~${gig.guest_count} gostiju` : null]
                    .filter(Boolean)
                    .join(' • ')
                : isPerformerGig
                  ? 'Bend traži zamjenu'
                  : 'Otvorena svirka'

              const cardBorderClass = isUrgentSos
                ? 'border-rose-500/35 hover:border-rose-400/55'
                : isPerformerGig
                  ? 'border-amber-500/30 hover:border-amber-400/50'
                  : 'border-cyan-500/30 hover:border-cyan-400/50'

              return (
                <motion.article
                  key={gig.id}
                  variants={CARD_ITEM}
                  whileHover={{ y: -2 }}
                  className={`flex flex-col justify-between gap-3 rounded-2xl border bg-[#0F141F]/90 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl transition-colors ${cardBorderClass}`}
                >
                  <div className="space-y-2.5">
                    {/* Gornji red: tip događaja / SOS + budžet */}
                    <div className="flex items-center justify-between gap-2">
                      {isUrgentSos ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/20 px-2.5 py-1 text-[11px] font-bold tracking-wide text-rose-400">
                          <AlertTriangle className="h-3 w-3 shrink-0" />
                          SOS HITNO
                        </span>
                      ) : isPerformerGig ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/12 px-2.5 py-1 text-[11px] font-semibold text-amber-300">
                          <Mic2 className="h-3 w-3 shrink-0 text-amber-400" />
                          <span>{eventBadge}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/35 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-300 tabular-nums">
                          <Sparkles className="h-3 w-3 shrink-0 text-cyan-400" />
                          <span>{eventBadge}</span>
                        </span>
                      )}

                      {gig.budget != null ? (
                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold tabular-nums ${
                            isPerformerGig
                              ? 'border-amber-500/35 bg-amber-500/10 text-amber-300'
                              : 'border-cyan-500/35 bg-cyan-500/10 text-cyan-300'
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

                    {/* Naziv organizatora + grad */}
                    <div className="min-w-0">
                      <h3 className="flex items-center gap-1.5 truncate text-base font-bold text-white">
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
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/65">
                        <span className="inline-flex items-center gap-1">
                          <MapPin
                            className={`h-3.5 w-3.5 ${isPerformerGig ? 'text-amber-400' : 'text-cyan-400'}`}
                          />
                          {gig.city}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <CalendarDays
                            className={`h-3.5 w-3.5 ${isUrgentSos ? 'text-rose-400' : isPerformerGig ? 'text-amber-400' : 'text-cyan-400'}`}
                          />
                          {dateLabel}
                        </span>
                        {isTender && gig.guest_count && (
                          <span className="inline-flex items-center gap-1 tabular-nums text-white/55">
                            <Users className="h-3.5 w-3.5" />
                            ~{gig.guest_count}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Žanrovi i napomena */}
                    {gig.genres_needed.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {gig.genres_needed.map((genre) => (
                          <span
                            key={genre}
                            className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-0.5 text-[11px] text-white/80"
                          >
                            {genre}
                          </span>
                        ))}
                      </div>
                    )}

                    {gig.notes && (
                      <p className="line-clamp-2 rounded-xl border border-white/[0.06] bg-[#070A10]/70 px-3 py-2 text-xs leading-relaxed text-white/75">
                        {gig.notes}
                      </p>
                    )}
                  </div>

                  {/* Akcija: Javi se na oglas */}
                  <div className="flex items-center gap-2 pt-1">
                    {waUrl ? (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-2.5 text-xs font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110 active:scale-[0.98]"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Javi se na oglas
                      </a>
                    ) : viberUrl ? (
                      <a
                        href={viberUrl}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-2.5 text-xs font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110 active:scale-[0.98]"
                      >
                        <Phone className="h-4 w-4" />
                        Javi se na oglas
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onOpenSosModal({ showForm: false })}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-2.5 text-xs font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110 active:scale-[0.98]"
                      >
                        Javi se na oglas
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}

                    {waUrl && viberUrl && (
                      <a
                        href={viberUrl}
                        aria-label="Javi se preko Vibera"
                        title="Viber"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] bg-[#7360F2]/90 text-white transition hover:bg-[#7360F2] active:scale-95"
                      >
                        <Phone className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                </motion.article>
              )
            })}
          </motion.div>
        )}
      </section>
    </div>
  )
}
