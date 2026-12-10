import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  Calendar,
  Car,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Heart,
  Images,
  Loader2,
  MapPin,
  Maximize2,
  MessageCircle,
  Music2,
  Package,
  Phone,
  SearchX,
  Share2,
  ShieldCheck,
  Sliders,
  Sparkles,
  Speaker,
  Star,
  Umbrella,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react'
import AudioEqualizer from '../components/AudioEqualizer'
import CoverMedia from '../components/CoverMedia'
import AvailabilityCalendar from '../components/AvailabilityCalendar'
import BookingBottomSheet from '../components/BookingBottomSheet'
import ClaimProfileModal from '../components/ClaimProfileModal'
import { useAuth } from '../context/AuthContext'
import { useFavorites } from '../hooks/useFavorites'
import { formatDateLong, formatDateShortWithWeekday, todayISO } from '../lib/dates'
import {
  buildDirectProfileInquiryMessage,
  buildViberUrl,
  buildWhatsAppUrl,
  formatDisplayPhone,
} from '../lib/messaging'
import { generateAvailabilityStory, type GeneratedStory } from '../lib/storyGenerator'
import { navigate } from '../lib/router'
import {
  fetchAcceptedGigsCount,
  fetchBlocksForPerformer,
  fetchPerformerById,
  fetchReviewsForPerformer,
  LINEUP_LABELS,
  TECHNICAL_RIDER_OPTIONS,
  TRAVEL_RADIUS_LABELS,
  type PerformerReviewItem,
  type PerformerView,
} from '../lib/performers'
import type { CalendarBlock, PerformancePackage, TechnicalRiderKey } from '../types/database'

const RIDER_ICONS: Record<TechnicalRiderKey, typeof Zap> = {
  power_220v: Zap,
  stage_space: Maximize2,
  parking: Car,
  sound_engineer: Sliders,
  covered_stage: Umbrella,
  mixer_available: Volume2,
}

interface PerformerProfilePageProps {
  performerId: string
  onBack: () => void
  onRequireAuth: () => void
}

const PENDING_BOOKING_PREFIX = 'svirka:pendingBooking:'

function savePendingDate(performerId: string, date: string) {
  try {
    sessionStorage.setItem(`${PENDING_BOOKING_PREFIX}${performerId}`, date)
  } catch {
    // ignore storage errors
  }
}

function consumePendingDate(performerId: string, isAuthenticated: boolean): string | null {
  try {
    const key = `${PENDING_BOOKING_PREFIX}${performerId}`
    const saved = sessionStorage.getItem(key)
    sessionStorage.removeItem(key)
    return isAuthenticated ? saved : null
  } catch {
    return null
  }
}

export default function PerformerProfilePage({
  performerId,
  onBack,
  onRequireAuth,
}: PerformerProfilePageProps) {
  const { user, profile } = useAuth()
  const { isFavorite, toggleFavorite } = useFavorites()
  const [performer, setPerformer] = useState<PerformerView | null>(null)
  const [blocks, setBlocks] = useState<CalendarBlock[]>([])
  const [reviews, setReviews] = useState<PerformerReviewItem[]>([])
  const [acceptedGigsCount, setAcceptedGigsCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [pendingDate] = useState<string | null>(() =>
    consumePendingDate(performerId, Boolean(user)),
  )
  const [selectedDate, setSelectedDate] = useState<string | null>(pendingDate)
  const [selectedPackage, setSelectedPackage] = useState<PerformancePackage | null>(null)
  const [showBookingSheet, setShowBookingSheet] = useState<boolean>(Boolean(pendingDate))
  const [showClaimModal, setShowClaimModal] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [highlightCalendar, setHighlightCalendar] = useState(false)
  const [storyModalOpen, setStoryModalOpen] = useState(false)
  const [storyLoading, setStoryLoading] = useState(false)
  const [generatedStory, setGeneratedStory] = useState<GeneratedStory | null>(null)
  const [storyShareHint, setStoryShareHint] = useState<string | null>(null)
  const calendarRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!toastMessage) return
    const timer = window.setTimeout(() => setToastMessage(null), 3500)
    return () => window.clearTimeout(timer)
  }, [toastMessage])

  useEffect(() => {
    if (!highlightCalendar) return
    const timer = window.setTimeout(() => setHighlightCalendar(false), 1800)
    return () => window.clearTimeout(timer)
  }, [highlightCalendar])

  useEffect(() => {
    if (!storyModalOpen) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setStoryModalOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [storyModalOpen])

  const galleryCount = performer?.galleryUrls.length ?? 0

  useEffect(() => {
    if (lightboxIndex === null || galleryCount === 0) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setLightboxIndex(null)
      else if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % galleryCount))
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + galleryCount) % galleryCount,
        )
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [lightboxIndex, galleryCount])

  useEffect(() => {
    let cancelled = false
    Promise.all([
      fetchPerformerById(performerId),
      fetchBlocksForPerformer(performerId),
      fetchAcceptedGigsCount(performerId),
      fetchReviewsForPerformer(performerId),
    ])
      .then(([p, b, count, revs]) => {
        if (cancelled) return
        setPerformer(p)
        setBlocks(b)
        setAcceptedGigsCount(count)
        setReviews(revs)
      })
      .catch((e: unknown) => {
        console.error('Greška pri učitavanju profila izvođača:', e)
        if (!cancelled) setError('Profil trenutno nije moguće učitati.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [performerId])

  function focusCalendar(message?: string) {
    if (message) setToastMessage(message)
    setHighlightCalendar(true)
    calendarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  function handleAddBandCta() {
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

  function handleSelectDate(date: string) {
    if (performer?.isDemo) {
      setToastMessage('Ovo je demo primjer profila. Dodaj svoj bend ili izaberi registrovanog izvođača.')
      return
    }
    setSelectedDate(date)
    setToastMessage(null)
    setHighlightCalendar(false)
    if (!user) {
      savePendingDate(performerId, date)
      onRequireAuth()
    } else {
      setShowBookingSheet(true)
    }
  }

  function handleCta() {
    if (performer?.isDemo) {
      handleAddBandCta()
      return
    }
    if (!selectedDate) {
      focusCalendar('Prvo odaberite slobodan datum u kalendaru')
      return
    }
    if (!user) {
      savePendingDate(performerId, selectedDate)
      onRequireAuth()
    } else {
      setShowBookingSheet(true)
    }
  }

  function handleChangeDate() {
    setShowBookingSheet(false)
    window.setTimeout(() => {
      focusCalendar()
    }, 50)
  }

  function handleSelectPackage(pkg: PerformancePackage) {
    if (performer?.isDemo) {
      setToastMessage('Ovo je demo primjer profila — ovako će klijenti birati tvoje pakete nastupa.')
      return
    }
    const isDeselect = selectedPackage?.id === pkg.id
    if (isDeselect) {
      setSelectedPackage(null)
      return
    }
    setSelectedPackage(pkg)
    if (selectedDate) {
      if (!user) {
        savePendingDate(performerId, selectedDate)
        onRequireAuth()
      } else {
        setShowBookingSheet(true)
      }
    } else {
      focusCalendar(`Paket „${pkg.name}“ izabran — sada odaberi slobodan datum`)
    }
  }

  async function handleShare() {
    if (!performer) return
    const url = window.location.href
    const shareData = {
      title: `${performer.fullName} — Svirka EPK`,
      text: 'Pogledaj nastupe, slobodne termine i pošalji upit za svirku:',
      url,
    }

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData)
        return
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') return
      }
    }

    try {
      await navigator.clipboard.writeText(url)
      setToastMessage('Link profila je kopiran! Pošaljite ga na Viber ili WhatsApp.')
    } catch {
      setToastMessage('Nije moguće automatski kopirati link. Kopirajte adresu iz browsera.')
    }
  }

  async function handleGenerateStory() {
    if (!performer) return
    setStoryModalOpen(true)
    setStoryLoading(true)
    setStoryShareHint(null)
    try {
      const result = await generateAvailabilityStory({
        fullName: performer.fullName,
        city: performer.city,
        genres: performer.genres,
        blockedDates: blocks.map((b) => b.event_date),
        profileUrl: window.location.href,
      })
      setGeneratedStory(result)
    } catch (err: unknown) {
      console.error('Greška pri generisanju Story slike:', err)
      setStoryModalOpen(false)
      setToastMessage('Nije moguće generisati Story sliku. Pokušajte ponovo.')
    } finally {
      setStoryLoading(false)
    }
  }

  function handleDownloadStory() {
    if (!generatedStory) return
    const link = document.createElement('a')
    link.href = generatedStory.dataUrl
    link.download = 'svirka-termini.png'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    setToastMessage('Slika je preuzeta (svirka-termini.png).')
  }

  async function handleShareStory() {
    if (!generatedStory || !performer) return
    setStoryShareHint(null)

    const file = new File([generatedStory.blob], 'svirka-termini.png', { type: 'image/png' })
    if (
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    ) {
      try {
        await navigator.share({
          files: [file],
          title: `${performer.fullName} — Slobodni termini`,
          text: 'Pogledaj slobodne termine za nastupe na Svirka.app',
        })
        return
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') return
      }
    }

    setStoryShareHint(
      'Ovaj browser ne podržava direktno dijeljenje fajla. Klikni "Preuzmi sliku" i objavi je iz galerije na Instagram Story.',
    )
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
      </div>
    )
  }

  if (!performer) {
    return (
      <div className="p-4">
        <button
          type="button"
          onClick={onBack}
          className="mb-8 flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0F141F]/90 px-3 py-2 text-sm shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl transition hover:border-cyan-500/40"
        >
          <ArrowLeft className="h-4 w-4" /> Nazad
        </button>
        <div className="flex flex-col items-center gap-2 py-16 text-center text-white/50">
          <SearchX className="h-10 w-10 text-cyan-400/60" />
          <p className="text-sm">{error ?? 'Izvođač nije pronađen.'}</p>
        </div>
      </div>
    )
  }

  const instagramHandle = performer.instagram?.replace(/^@/, '').trim()
  const directWhatsAppUrl = !performer.isDemo
    ? buildWhatsAppUrl(performer.phoneWhatsapp, buildDirectProfileInquiryMessage())
    : null
  const directViberUrl = !performer.isDemo ? buildViberUrl(performer.phoneWhatsapp) : null
  const formattedPhone = !performer.isDemo ? formatDisplayPhone(performer.phoneWhatsapp) : null
  const isOwner = Boolean(user && user.id === performer.id)
  const riderItems = TECHNICAL_RIDER_OPTIONS.filter((opt) =>
    performer.technicalRider.includes(opt.key),
  )

  function handleDirectViberClick() {
    if (!directViberUrl) return
    if (formattedPhone && typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(formattedPhone).catch(() => {})
    }
    setToastMessage(
      formattedPhone
        ? `Otvaramo Viber... Broj ${formattedPhone} je kopiran u clipboard ako si na računaru bez Viber aplikacije.`
        : 'Otvaramo Viber chat...',
    )
    window.location.href = directViberUrl
  }
  const today = todayISO()
  const upcomingPublicGigs = performer.publicGigs
    .filter((gig) => gig.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))

  return (
    <div className="pb-36 md:mx-auto md:max-w-2xl md:pb-28 md:pt-4">
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            key="profile-toast"
            role="alert"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="fixed left-1/2 top-4 z-50 flex w-[calc(100%-2rem)] max-w-[448px] -translate-x-1/2 items-center gap-2.5 rounded-2xl border border-cyan-500/45 bg-[#0F141F]/95 px-4 py-3 text-xs font-semibold text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_16px_40px_rgba(0,0,0,0.7)] backdrop-blur-xl"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-cyan-400" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cover */}
      <div className="relative aspect-[4/5] max-h-[75vh] w-full overflow-hidden md:rounded-3xl md:border md:border-white/[0.08]">
        <CoverMedia performer={performer} variant="hero" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/60 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-[#070A10] via-[#070A10]/60 to-transparent" />

        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={onBack}
          className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#070A10]/65 px-3 py-2 text-sm font-medium backdrop-blur-xl transition hover:border-cyan-500/40"
        >
          <ArrowLeft className="h-4 w-4" /> Nazad
        </motion.button>

        <div className="absolute right-4 top-4 flex items-center gap-2">
          {performer.isDemo && (
            <span className="rounded-full border border-amber-500/35 bg-[#070A10]/75 px-2.5 py-1 text-[11px] font-medium text-amber-200 backdrop-blur-xl">
              Demo primjer
            </span>
          )}
          {!performer.isDemo && !performer.isClaimed && (
            <span className="rounded-full border border-amber-500/35 bg-[#070A10]/75 px-2.5 py-1 text-[11px] font-medium text-amber-200 backdrop-blur-xl">
              Katalog profil
            </span>
          )}
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={() => toggleFavorite(performer.id)}
            aria-label={isFavorite(performer.id) ? 'Ukloni iz sačuvanih' : 'Sačuvaj izvođača'}
            aria-pressed={isFavorite(performer.id)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.12] bg-[#070A10]/65 backdrop-blur-xl transition hover:border-cyan-500/40"
          >
            <Heart
              className={`h-4 w-4 transition ${
                isFavorite(performer.id) ? 'fill-rose-500 text-rose-500' : 'text-white'
              }`}
            />
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => void handleShare()}
            className="flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#070A10]/65 px-3 py-2 text-sm font-medium backdrop-blur-xl transition hover:border-cyan-500/40"
          >
            <Share2 className="h-4 w-4 text-cyan-400" /> Podijeli
          </motion.button>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4">
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl font-bold leading-tight text-white">{performer.fullName}</h1>
            <span className="inline-flex h-7 items-center justify-center rounded-full border border-sky-500/30 bg-sky-500/15 px-2.5 text-sky-400 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-md">
              <AudioEqualizer size="md" tone="cyan" />
            </span>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-white/75">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-cyan-400" />
              {performer.city}
              {performer.lineupType && <> · {LINEUP_LABELS[performer.lineupType]}</>}
            </span>
            {performer.averageRating != null && performer.reviewCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-[#070A10]/70 px-2.5 py-0.5 text-xs font-semibold text-amber-300 tabular-nums backdrop-blur-md">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {performer.averageRating.toFixed(1)}
                <span className="text-white/55">({performer.reviewCount})</span>
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="space-y-5 p-4 md:px-0">
        {/* Žanrovi */}
        {performer.genres.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {performer.genres.map((g) => (
              <span
                key={g}
                className="rounded-full border border-white/[0.08] bg-[#0F141F]/90 px-3 py-1 text-sm text-white/85 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl"
              >
                {g}
              </span>
            ))}
          </div>
        )}

        {/* Bedževi povjerenja i radijusa putovanja */}
        {(performer.travelRadius || acceptedGigsCount >= 1) && (
          <div className="flex flex-wrap gap-2">
            {performer.travelRadius && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/40 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
                <Car className="h-3.5 w-3.5 text-cyan-400" />
                {TRAVEL_RADIUS_LABELS[performer.travelRadius]}
              </span>
            )}
            {acceptedGigsCount >= 1 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/12 px-3 py-1 text-xs font-medium text-amber-300 tabular-nums">
                <CheckCircle2 className="h-3.5 w-3.5 text-amber-400" />
                Preko Svirke: {acceptedGigsCount} zakazanih nastupa
              </span>
            )}
          </div>
        )}

        {/* Ozvučenje + cijena */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-3.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
            <div className="flex items-center gap-2 text-xs text-white/55">
              {performer.hasOwnSound ? (
                <Speaker className="h-4 w-4 text-emerald-400" />
              ) : (
                <VolumeX className="h-4 w-4 text-sky-400" />
              )}
              Ozvučenje
            </div>
            <p
              className={`mt-1 text-sm font-semibold ${
                performer.hasOwnSound ? 'text-emerald-400' : 'text-sky-300'
              }`}
            >
              {performer.hasOwnSound ? 'Ima sopstveno ozvučenje' : 'Bez sopstvenog ozvučenja'}
            </p>
          </div>
          <div className="rounded-2xl border border-cyan-500/30 bg-[#0F141F]/90 p-3.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
            <div className="flex items-center gap-2 text-xs text-white/55">
              <Banknote className="h-4 w-4 text-cyan-400" /> Početna cijena
            </div>
            <p className="mt-1 text-sm font-bold text-cyan-300 tabular-nums">
              {performer.startingPrice != null ? `od ${performer.startingPrice} €` : 'Na upit'}
            </p>
          </div>
        </div>

        {/* Direktan kontakt preko WhatsApp i Viber dugmadi */}
        {(directWhatsAppUrl || directViberUrl) && (
          <section className="rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-3.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-white/80">
                Direktan kontakt bez posrednika
              </p>
              {formattedPhone && (
                <span className="text-[11px] text-white/45 tabular-nums">{formattedPhone}</span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {directWhatsAppUrl && (
                <motion.a
                  href={directWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileTap={{ scale: 0.98 }}
                  className="flex items-center justify-center gap-2 rounded-xl border border-[#25D366]/40 bg-[#25D366]/15 py-2.5 text-sm font-semibold text-[#4ADE80] transition hover:bg-[#25D366]/25"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  WhatsApp
                </motion.a>
              )}
              {directViberUrl && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={handleDirectViberClick}
                  className="flex items-center justify-center gap-2 rounded-xl border border-[#7360F2]/45 bg-[#7360F2]/20 py-2.5 text-sm font-semibold text-[#C4B5FD] transition hover:bg-[#7360F2]/30"
                >
                  <Phone className="h-4 w-4 shrink-0" />
                  Viber
                </motion.button>
              )}
            </div>
          </section>
        )}

        {/* Bio */}
        <section className="rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
          <h2 className="mb-2 text-base font-semibold text-white">O izvođaču</h2>
          <p className="text-sm leading-relaxed text-white/75">
            {performer.bio?.trim() || 'Izvođač još nije dodao opis.'}
          </p>
        </section>

        {/* Repertoar */}
        {performer.repertoire?.trim() && (
          <section className="rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
            <h2 className="mb-2 flex items-center gap-2 text-base font-semibold">
              <Music2 className="h-4 w-4 text-cyan-400" />
              Repertoar
            </h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-white/75">
              {performer.repertoire.trim()}
            </p>
          </section>
        )}

        {/* Paketi nastupa */}
        {performer.packages.length > 0 && (
          <section className="rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <Package className="h-4 w-4 text-amber-400" />
                Paketi nastupa
              </h2>
              <span className="text-[11px] text-white/50">Dodirni paket za brz upit</span>
            </div>
            <div className="space-y-2.5">
              {performer.packages.map((pkg) => {
                const active = selectedPackage?.id === pkg.id
                return (
                  <motion.button
                    key={pkg.id}
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    onClick={() => handleSelectPackage(pkg)}
                    className={`block w-full rounded-xl border p-3.5 text-left transition ${
                      active
                        ? 'border-amber-400/65 bg-amber-500/15 shadow-md shadow-amber-500/15'
                        : 'border-white/[0.08] bg-white/[0.03] hover:border-amber-500/35 hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white">{pkg.name}</span>
                          {active && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                              <Check className="h-2.5 w-2.5" /> Izabran
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-white/55">
                          <Clock className="h-3 w-3 text-amber-400" />
                          {pkg.duration}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-sm font-bold text-amber-300 tabular-nums">
                        {pkg.price} €
                      </span>
                    </div>
                    {pkg.description && (
                      <p className="mt-2 text-xs leading-relaxed text-white/65">
                        {pkg.description}
                      </p>
                    )}
                  </motion.button>
                )
              })}
            </div>
          </section>
        )}

        {/* Galerija fotografija */}
        {performer.galleryUrls.length > 0 && (
          <section className="rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <Images className="h-4 w-4 text-cyan-400" />
                Galerija sa nastupa
              </h2>
              <span className="text-xs font-medium text-white/50 tabular-nums">
                {performer.galleryUrls.length}{' '}
                {performer.galleryUrls.length === 1 ? 'slika' : 'slike'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {performer.galleryUrls.map((url, idx) => (
                <motion.button
                  key={`${url}-${idx}`}
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setLightboxIndex(idx)}
                  aria-label={`Otvori fotografiju ${idx + 1} u punoj veličini`}
                  className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-white/[0.08] bg-[#070A10] transition-colors hover:border-cyan-400/50"
                >
                  <img
                    src={url}
                    alt={`${performer.fullName} — fotografija ${idx + 1}`}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                </motion.button>
              ))}
            </div>
          </section>
        )}

        {/* Tehnički uslovi */}
        {riderItems.length > 0 && (
          <section className="rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
            <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
              <Sliders className="h-4 w-4 text-cyan-400" />
              Tehnički uslovi
            </h2>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {riderItems.map(({ key, label }) => {
                const Icon = RIDER_ICONS[key]
                return (
                  <li
                    key={key}
                    className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 text-xs font-medium text-white/85"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span>{label}</span>
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        {/* Instagram */}
        {instagramHandle && (
          <a
            href={`https://instagram.com/${encodeURIComponent(instagramHandle)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-3.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl transition-colors hover:border-cyan-500/40"
          >
            <span className="flex items-center gap-3">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5 text-[#E1306C]"
                aria-hidden="true"
              >
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
              <span className="text-sm font-medium">@{instagramHandle}</span>
            </span>
            <ExternalLink className="h-4 w-4 text-white/40" />
          </a>
        )}

        {/* Gdje nas možete čuti uživo */}
        {upcomingPublicGigs.length > 0 && (
          <section className="rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
            <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
              <Calendar className="h-4 w-4 text-cyan-400" />
              Gdje nas možete čuti uživo
            </h2>
            <ul className="space-y-2">
              {upcomingPublicGigs.map((gig) => (
                <li
                  key={gig.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white tabular-nums">
                      {formatDateShortWithWeekday(gig.date)} • {gig.venue_name}, {gig.city}
                    </p>
                  </div>
                  <MapPin className="h-4 w-4 shrink-0 text-cyan-400" />
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Verifikovane recenzije */}
        {reviews.length > 0 && (
          <section className="rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                Verifikovane recenzije
              </h2>
              {performer.averageRating != null && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 text-xs font-bold text-amber-300 tabular-nums">
                  {performer.averageRating.toFixed(1)} · {reviews.length}{' '}
                  {reviews.length === 1 ? 'ocjena' : 'ocjene'}
                </span>
              )}
            </div>
            <ul className="space-y-2.5">
              {reviews.map((rev) => (
                <li
                  key={rev.id}
                  className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">
                        {rev.reviewerName}
                      </p>
                      <p className="text-[11px] text-white/50 tabular-nums">
                        {rev.reviewerRole === 'client' ? 'Privatni organizator' : 'Lokal / Klub'}
                        {rev.reviewerCity ? ` · ${rev.reviewerCity}` : ''}
                      </p>
                    </div>
                    <div
                      className="flex shrink-0 items-center gap-0.5"
                      aria-label={`Ocjena ${rev.rating} od 5`}
                    >
                      {Array.from({ length: 5 }, (_, idx) => (
                        <Star
                          key={idx}
                          className={`h-3.5 w-3.5 ${
                            idx < rev.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-white/20'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  {rev.comment && (
                    <p className="mt-2 text-xs leading-relaxed text-white/75">{rev.comment}</p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Kalendar */}
        <section ref={calendarRef} className="scroll-mt-16">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">Kalendar zauzetosti</h2>
            <span className="text-xs text-white/50">
              {performer.isDemo ? 'Demo primjer kalendara' : 'Klikni na slobodan datum'}
            </span>
          </div>
          <AvailabilityCalendar
            blocks={blocks}
            selectedDate={selectedDate}
            onSelectDate={handleSelectDate}
            onBlockedDateClick={(msg) => setToastMessage(msg)}
            highlighted={highlightCalendar}
          />
          <motion.button
            type="button"
            whileTap={{ scale: 0.985 }}
            onClick={() => void handleGenerateStory()}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-cyan-500/40 bg-gradient-to-r from-cyan-500/15 via-[#0F141F]/90 to-blue-600/15 px-4 py-3 text-sm font-semibold text-cyan-200 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl transition hover:border-cyan-400/65 hover:text-white"
          >
            <Sparkles className="h-4 w-4 text-cyan-400" />
            <span>Story sa terminima</span>
          </motion.button>
        </section>

        {/* Diskretan baner za preuzimanje profila (Claim Profile) */}
        {!performer.isDemo && !isOwner && (
          <section className="flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-[#0F141F]/75 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4.5 w-4.5 shrink-0 text-amber-400/90" />
              <div className="min-w-0">
                {!performer.isClaimed && (
                  <span className="mb-1 inline-block rounded-full border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                    Nepreuzet profil iz kataloga
                  </span>
                )}
                <p className="text-xs leading-relaxed text-white/70">
                  Ovo je vaš bend ili profil? Preuzmite kontrolu nad terminima i cijenom.
                </p>
              </div>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setShowClaimModal(true)}
              className="shrink-0 self-start rounded-xl border border-amber-500/40 bg-amber-500/12 px-3.5 py-2 text-xs font-semibold text-amber-300 transition hover:border-amber-400/65 hover:bg-amber-500/20 sm:self-auto"
            >
              Preuzmi profil
            </motion.button>
          </section>
        )}
      </div>

      {/* Fiksni CTA ili informativni Demo baner */}
      <div className="pointer-events-none fixed bottom-16 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 bg-gradient-to-t from-[#070A10] via-[#070A10]/92 to-transparent px-4 pb-3 pt-6 md:bottom-0 md:max-w-2xl">
        {performer.isDemo ? (
          <div className="pointer-events-auto flex flex-col gap-2.5 rounded-2xl border border-amber-500/35 bg-[#0F141F]/95 p-3.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_16px_40px_rgba(0,0,0,0.75)] backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-amber-300">Demo primjer profila</p>
              <p className="mt-0.5 text-[11px] leading-snug text-white/65">
                Svirka je upravo lansirana — prikaži svoj bend, kalendar i pakete bez provizije.
              </p>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={handleAddBandCta}
              className="shrink-0 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-2.5 text-xs font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110 sm:text-sm"
            >
              Dodaj svoj bend na Svirku
            </motion.button>
          </div>
        ) : (
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={handleCta}
            className="pointer-events-auto w-full rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-600 py-3.5 text-base font-semibold text-slate-950 tabular-nums shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
          >
            {selectedDate
              ? `Pošalji upit · ${formatDateLong(selectedDate)}`
              : 'Pošalji upit za svirku'}
          </motion.button>
        )}
      </div>

      <AnimatePresence>
        {showClaimModal && (
          <ClaimProfileModal
            performerId={performer.id}
            performerName={performer.fullName}
            onClose={() => setShowClaimModal(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showBookingSheet && selectedDate && (
          <BookingBottomSheet
            key={`booking-bottom-sheet-${selectedPackage?.id ?? 'none'}`}
            performer={performer}
            profile={profile}
            initialBlocks={blocks}
            selectedDate={selectedDate}
            selectedPackage={selectedPackage}
            onClose={() => setShowBookingSheet(false)}
            onChangeDate={handleChangeDate}
            onGoToInquiries={() => {
              setShowBookingSheet(false)
              navigate('/inquiries')
            }}
          />
        )}
      </AnimatePresence>

      {/* Fullscreen Lightbox za galeriju fotografija */}
      <AnimatePresence>
        {lightboxIndex !== null && performer.galleryUrls[lightboxIndex] && (
          <motion.div
            key="gallery-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label="Pregled fotografije"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setLightboxIndex(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#070A10]/92 p-4 backdrop-blur-xl"
          >
            <div className="absolute left-4 top-4 rounded-full border border-white/[0.12] bg-[#0F141F]/90 px-3 py-1 text-xs font-semibold text-cyan-300 tabular-nums backdrop-blur-md">
              {lightboxIndex + 1} / {performer.galleryUrls.length}
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={() => setLightboxIndex(null)}
              aria-label="Zatvori galeriju"
              className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.12] bg-[#0F141F]/90 text-white transition hover:border-cyan-400/50 hover:text-cyan-300"
            >
              <X className="h-5 w-5" />
            </motion.button>

            {performer.galleryUrls.length > 1 && (
              <>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={(e) => {
                    e.stopPropagation()
                    setLightboxIndex(
                      (lightboxIndex - 1 + performer.galleryUrls.length) %
                        performer.galleryUrls.length,
                    )
                  }}
                  aria-label="Prethodna fotografija"
                  className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/[0.12] bg-[#0F141F]/85 text-white backdrop-blur-md transition hover:border-cyan-400/50 hover:text-cyan-300 sm:left-6"
                >
                  <ChevronLeft className="h-5 w-5" />
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={(e) => {
                    e.stopPropagation()
                    setLightboxIndex((lightboxIndex + 1) % performer.galleryUrls.length)
                  }}
                  aria-label="Sljedeća fotografija"
                  className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/[0.12] bg-[#0F141F]/85 text-white backdrop-blur-md transition hover:border-cyan-400/50 hover:text-cyan-300 sm:right-6"
                >
                  <ChevronRight className="h-5 w-5" />
                </motion.button>
              </>
            )}

            <motion.img
              key={performer.galleryUrls[lightboxIndex]}
              src={performer.galleryUrls[lightboxIndex]}
              alt={`${performer.fullName} — fotografija ${lightboxIndex + 1}`}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[84vh] max-w-[92vw] rounded-2xl border border-white/[0.1] object-contain shadow-2xl"
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {storyModalOpen && (
          <motion.div
            key="story-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Instagram Story sa slobodnim terminima"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={() => setStoryModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              className="flex max-h-[92vh] w-full max-w-sm flex-col rounded-3xl border border-white/[0.08] bg-[#0F141F]/95 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_24px_60px_rgba(0,0,0,0.85)] backdrop-blur-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-cyan-400" />
                  <h3 className="text-sm font-semibold text-white">Story sa terminima (9:16)</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setStoryModalOpen(false)}
                  aria-label="Zatvori pregled"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04] text-white/70 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-1 items-center justify-center overflow-hidden rounded-2xl border border-white/[0.08] bg-[#070A10]">
                {storyLoading || !generatedStory ? (
                  <div className="flex aspect-[9/16] max-h-[58vh] w-full items-center justify-center">
                    <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
                  </div>
                ) : (
                  <img
                    src={generatedStory.dataUrl}
                    alt={`Slobodni termini za ${performer.fullName}`}
                    className="max-h-[58vh] w-auto object-contain"
                  />
                )}
              </div>

              {storyShareHint && (
                <p className="mt-3 rounded-xl border border-cyan-500/35 bg-cyan-500/10 px-3 py-2 text-xs leading-relaxed text-cyan-200">
                  {storyShareHint}
                </p>
              )}

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  disabled={storyLoading || !generatedStory}
                  onClick={handleDownloadStory}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-white/10 disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  <span>Preuzmi sliku</span>
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  disabled={storyLoading || !generatedStory}
                  onClick={() => void handleShareStory()}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 px-3 py-2.5 text-xs font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:opacity-50"
                >
                  <Share2 className="h-4 w-4" />
                  <span>Podijeli na Story</span>
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
