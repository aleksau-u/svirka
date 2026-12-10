import { useState } from 'react'
import { Compass, Heart, MapPin, Play, Star, Volume2, X } from 'lucide-react'
import { motion } from 'motion/react'
import AudioEqualizer from './AudioEqualizer'
import CoverMedia from './CoverMedia'
import StatusBadge from './StatusBadge'
import { LINEUP_LABELS, type PerformerView } from '../lib/performers'
import { parsePromoVideoUrl } from '../lib/videoUtils'
import type { CalendarBlockStatus } from '../types/database'

interface PerformerCardProps {
  performer: PerformerView
  /** undefined = datum nije izabran; null = slobodan */
  status: CalendarBlockStatus | null | undefined
  /** Udaljenost u km od izabranog grada (prikazuje bedž ako je > 0) */
  distanceKm?: number | null
  isFavorite?: boolean
  onToggleFavorite?: (id: string) => void
  onOpen: (id: string) => void
}

const PERFORMER_CARD_VARIANTS = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.34, ease: [0.22, 1, 0.36, 1] as const },
  },
}

export function PerformerCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl"
    >
      <div className="relative aspect-[4/5] w-full animate-pulse bg-gradient-to-b from-white/[0.04] via-white/[0.02] to-[#070A10]">
        <div className="absolute left-3 right-3 top-3 flex items-center justify-between">
          <div className="h-6 w-20 rounded-full bg-white/[0.08]" />
          <div className="flex items-center gap-2">
            <div className="h-6 w-20 rounded-full bg-white/[0.08]" />
            <div className="h-8 w-8 rounded-full bg-white/[0.08]" />
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 space-y-3 p-4">
          <div className="flex items-end justify-between gap-3">
            <div className="space-y-2">
              <div className="h-6 w-44 rounded-lg bg-white/[0.1]" />
              <div className="h-4 w-28 rounded-md bg-white/[0.07]" />
            </div>
            <div className="h-6 w-14 rounded-lg bg-cyan-500/25" />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex gap-1.5">
              <div className="h-5 w-16 rounded-full bg-white/[0.08]" />
              <div className="h-5 w-20 rounded-full bg-white/[0.08]" />
            </div>
            <div className="h-5 w-16 rounded-md bg-cyan-500/20" />
          </div>
        </div>
      </div>
    </div>
  )
}

export default function PerformerCard({
  performer,
  status,
  distanceKm = null,
  isFavorite = false,
  onToggleFavorite,
  onOpen,
}: PerformerCardProps) {
  const [heartPulse, setHeartPulse] = useState(0)
  const [playingInline, setPlayingInline] = useState(false)
  const promoMedia = parsePromoVideoUrl(performer.coverVideoUrl)

  return (
    <motion.div
      variants={PERFORMER_CARD_VARIANTS}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.985 }}
      transition={{ type: 'spring', stiffness: 380, damping: 28 }}
      className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_14px_34px_rgba(0,0,0,0.45)] backdrop-blur-xl transition-colors hover:border-cyan-400/40"
    >
      <button
        type="button"
        onClick={() => onOpen(performer.id)}
        className="block w-full text-left"
      >
        <div className="relative aspect-[4/5] w-full overflow-hidden">
          <div className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-105">
            <CoverMedia performer={performer} variant="card" />
          </div>

          {/* Suptilna gornja vinjeta za bedževe */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/55 to-transparent" />

          {/* Mekani tamni gradijent preko donje polovine naslovne fotografije */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-[#0F141F] via-[#0F141F]/60 to-transparent" />

          <div className="absolute left-3 right-14 top-3 flex flex-wrap items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {performer.isDemo && (
                <span className="rounded-full border border-amber-500/30 bg-[#070A10]/70 px-2.5 py-1 text-[11px] font-medium text-amber-200/90 backdrop-blur-md">
                  Demo primjer
                </span>
              )}
              {distanceKm != null && distanceKm > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/40 bg-[#070A10]/75 px-2.5 py-1 text-[11px] font-medium text-cyan-300 backdrop-blur-md tabular-nums">
                  <Compass className="h-3 w-3 shrink-0 text-cyan-400" />
                  ~{distanceKm} km • {performer.city}
                </span>
              )}
            </div>
            {status !== undefined && (
              <div className="inline-flex items-center gap-1.5">
                <span className="inline-flex h-6 items-center justify-center rounded-full border border-sky-500/30 bg-sky-500/15 px-2 text-sky-400 backdrop-blur-md">
                  <AudioEqualizer size="sm" tone="cyan" />
                </span>
                <StatusBadge status={status} />
              </div>
            )}
          </div>

          <div className="absolute inset-x-0 bottom-0 space-y-2 p-4">
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <h3 className="truncate text-xl font-bold leading-tight text-white">
                  {performer.fullName}
                </h3>
                <p className="mt-0.5 flex items-center gap-1.5 text-sm text-white/75">
                  <span className="inline-flex min-w-0 items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                    <span className="truncate">{performer.city}</span>
                  </span>
                  {performer.averageRating != null && performer.reviewCount > 0 && (
                    <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-amber-300 tabular-nums">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {performer.averageRating.toFixed(1)}
                      <span className="text-white/45">({performer.reviewCount})</span>
                    </span>
                  )}
                </p>
              </div>
              {performer.lineupType && (
                <span className="shrink-0 rounded-lg bg-gradient-to-r from-amber-400 to-orange-500 px-2.5 py-1 text-xs font-semibold text-slate-950 shadow-lg shadow-amber-500/20">
                  {LINEUP_LABELS[performer.lineupType]}
                </span>
              )}
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                {performer.genres.slice(0, 3).map((g) => (
                  <span
                    key={g}
                    className="rounded-full border border-white/[0.1] bg-white/[0.08] px-2 py-0.5 text-[11px] text-white/85 backdrop-blur-md"
                  >
                    {g}
                  </span>
                ))}
                {performer.hasOwnSound && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-medium text-slate-300 backdrop-blur-md">
                    <Volume2 className="h-3 w-3" />
                    Sopstveno ozvučenje
                  </span>
                )}
              </div>
              {performer.startingPrice != null && (
                <span className="shrink-0 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2 py-0.5 text-sm font-bold text-cyan-300 tabular-nums backdrop-blur-md">
                  od {performer.startingPrice} €
                </span>
              )}
            </div>
          </div>
        </div>
      </button>

      {promoMedia && !playingInline && (
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={(e) => {
            e.stopPropagation()
            if (promoMedia.kind === 'instagram') {
              window.open(promoMedia.url, '_blank', 'noopener,noreferrer')
            } else {
              setPlayingInline(true)
            }
          }}
          aria-label={`Pusti snimak — ${performer.fullName}`}
          className="absolute left-1/2 top-1/2 z-10 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-cyan-400/45 bg-[#070A10]/65 text-cyan-400 shadow-lg shadow-cyan-500/20 backdrop-blur-md transition hover:scale-105 hover:border-cyan-300/70 hover:bg-[#070A10]/80"
        >
          <Play className="ml-0.5 h-6 w-6 fill-cyan-400 text-cyan-400" />
        </motion.button>
      )}

      {playingInline && promoMedia && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#070A10]/95 p-3 backdrop-blur-md"
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setPlayingInline(false)
            }}
            aria-label="Zatvori player"
            className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>

          {promoMedia.kind === 'youtube' && (
            <div className="aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-black shadow-2xl">
              <iframe
                src={`${promoMedia.embedUrl}&autoplay=1`}
                title={`${performer.fullName} — video`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          )}

          {promoMedia.kind === 'direct' && (
            <video
              src={promoMedia.url}
              controls
              autoPlay
              playsInline
              className="max-h-full w-full rounded-xl border border-white/10 bg-black object-contain"
            />
          )}

          {promoMedia.kind === 'audio' && (
            <div className="w-full space-y-3 rounded-2xl border border-white/10 bg-[#0F141F]/90 p-4 text-center">
              <p className="truncate text-sm font-semibold text-white">{performer.fullName}</p>
              <audio src={promoMedia.url} controls autoPlay className="w-full" />
            </div>
          )}
        </div>
      )}

      {onToggleFavorite && (
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={() => {
            setHeartPulse((n) => n + 1)
            onToggleFavorite(performer.id)
          }}
          aria-label={isFavorite ? 'Ukloni iz sačuvanih' : 'Sačuvaj izvođača'}
          aria-pressed={isFavorite}
          className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.12] bg-[#070A10]/65 backdrop-blur-md transition-colors hover:border-cyan-400/40"
        >
          <motion.span
            key={heartPulse}
            animate={heartPulse > 0 ? { scale: [1, 1.3, 1] } : { scale: 1 }}
            transition={{ duration: 0.35, ease: [0.34, 1.56, 0.64, 1] }}
            className="flex items-center justify-center"
          >
            <Heart
              className={`h-4 w-4 transition-colors ${
                isFavorite ? 'fill-rose-500 text-rose-500' : 'text-white/85'
              }`}
            />
          </motion.span>
        </motion.button>
      )}
    </motion.div>
  )
}
