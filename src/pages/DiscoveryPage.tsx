import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import {
  CalendarDays,
  ChevronDown,
  List,
  Loader2,
  Map as MapIcon,
  MapPin,
  Mic2,
  Plus,
  RotateCcw,
  Search,
  SearchX,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import PerformerCard, { PerformerCardSkeleton } from '../components/PerformerCard'
import CityPickerModal from '../components/CityPickerModal'
import DatePickerModal from '../components/DatePickerModal'
import FilterBottomSheet, { type EventCategory } from '../components/FilterBottomSheet'
import { useFavorites } from '../hooks/useFavorites'
import {
  DISCOVERY_GENRES,
  fetchFreePerformersForDates,
  fetchRealPerformers,
  fetchStatusesForDate,
  withDemoFallback,
  type PerformerView,
} from '../lib/performers'
import { getThisWeekendDates, MONTH_SHORT, todayISO } from '../lib/dates'
import { ALL_CITIES_OPTION, calculateDistanceKm } from '../data/locations'
import type { CalendarBlockStatus, GigListingType, LineupType } from '../types/database'

const PerformersMap = lazy(() => import('../components/PerformersMap'))
const PerformerHomeSection = lazy(() => import('../components/PerformerHomeSection'))
const EmergencyGigsModal = lazy(() => import('../components/EmergencyGigsModal'))
const FETCH_TIMEOUT_MS = 4000
const NEARBY_RADIUS_KM = 80
const SPRING_TRANSITION = { type: 'spring' as const, stiffness: 400, damping: 30 }

const LIST_STAGGER_VARIANTS = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
    },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: 0.18 },
  },
}

export type HomeRoleMode = 'organizer' | 'performer'
type QuickChipId = 'all' | 'weekend' | 'band' | 'solo_duo' | 'dj' | 'own_sound'
type ViewMode = 'list' | 'map'

const ROLE_SWITCH_OPTIONS: { id: HomeRoleMode; label: string; icon: typeof Search }[] = [
  { id: 'organizer', label: 'Tražim muziku', icon: Search },
  { id: 'performer', label: 'Ja sam izvođač', icon: Mic2 },
]

const QUICK_CHIPS: { id: QuickChipId; label: string }[] = [
  { id: 'all', label: 'Sve' },
  { id: 'weekend', label: 'Slobodni vikend' },
  { id: 'band', label: 'Bend' },
  { id: 'solo_duo', label: 'Solo / Duo' },
  { id: 'dj', label: 'DJ' },
  { id: 'own_sound', label: 'Ozvučenje' },
]

function formatCompactDate(iso: string): string {
  const [, m, d] = iso.split('-').map(Number)
  return `${d}. ${MONTH_SHORT[m - 1] ?? ''}`
}

function matchesEventCategory(p: PerformerView, category: EventCategory): boolean {
  if (category === 'all') return true
  const text = `${p.bio ?? ''} ${p.repertoire ?? ''} ${p.genres.join(' ')}`.toLowerCase()

  if (category === 'wedding') {
    return (
      p.lineupType === 'band' ||
      p.genres.some((g) => /narodna|kafana|ex-yu|zabavna/i.test(g)) ||
      /svadb|veselj|kolo|proslav/.test(text)
    )
  }
  if (category === 'club') {
    return (
      p.lineupType === 'dj' ||
      p.lineupType === 'band' ||
      p.genres.some((g) => /house|narodna|kafana|pop\/rock/i.test(g)) ||
      /klub|bar|kafan|splav|podij/.test(text)
    )
  }
  if (category === 'private') {
    return (
      p.hasOwnSound ||
      p.lineupType === 'band' ||
      p.lineupType === 'duo' ||
      p.lineupType === 'dj' ||
      /privatn|žurk|rođendan|proslav/.test(text)
    )
  }
  // lounge (Restoran / Terasa)
  return (
    p.lineupType === 'solo' ||
    p.lineupType === 'duo' ||
    p.genres.some((g) => /akustika|jazz|funk/i.test(g)) ||
    /teras|večer|vinarij|bašt|konob/.test(text)
  )
}

interface DiscoveryPageProps {
  homeRole?: HomeRoleMode
  onHomeRoleChange?: (role: HomeRoleMode) => void
  onOpenPerformer: (id: string) => void
  onRequireAuth: () => void
}

export default function DiscoveryPage({
  homeRole: controlledHomeRole,
  onHomeRoleChange,
  onOpenPerformer,
  onRequireAuth,
}: DiscoveryPageProps) {
  const { favoriteSet, count: favoritesCount, isFavorite, toggleFavorite } = useFavorites()
  const [internalHomeRole, setInternalHomeRole] = useState<HomeRoleMode>('organizer')
  const homeRole = controlledHomeRole ?? internalHomeRole
  const setHomeRole = onHomeRoleChange ?? setInternalHomeRole

  const [searchQuery, setSearchQuery] = useState('')
  const [city, setCity] = useState(ALL_CITIES_OPTION)
  const [includeNearby, setIncludeNearby] = useState(false)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [minBudget, setMinBudget] = useState('')
  const [maxBudget, setMaxBudget] = useState('')
  const [genre, setGenre] = useState(DISCOVERY_GENRES[0])
  const [eventCategory, setEventCategory] = useState<EventCategory>('all')
  const [lineup, setLineup] = useState<'all' | LineupType>('all')
  const [onlyOwnSound, setOnlyOwnSound] = useState(false)
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [onlyFreeWeekend, setOnlyFreeWeekend] = useState(false)
  const [quickChip, setQuickChip] = useState<QuickChipId>('all')
  const [viewMode, setViewMode] = useState<ViewMode>('list')

  const [cityPickerOpen, setCityPickerOpen] = useState(false)
  const [datePickerOpen, setDatePickerOpen] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [sosModalConfig, setSosModalConfig] = useState<{
    open: boolean
    showForm: boolean
    listingType: GigListingType
  }>({ open: false, showForm: false, listingType: 'sos' })

  const [isHeaderVisible, setIsHeaderVisible] = useState(true)
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const lastScrollY = useRef(0)

  const [performers, setPerformers] = useState<PerformerView[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [statuses, setStatuses] = useState<Map<string, CalendarBlockStatus>>(new Map())
  const [weekendFreeIds, setWeekendFreeIds] = useState<Set<string> | null>(null)

  const [today] = useState(todayISO)
  const effectiveDate = selectedDate ?? today
  const weekendDates = useMemo(() => getThisWeekendDates(), [])

  function openSosModal(options: { showForm: boolean; listingType?: GigListingType }) {
    setSosModalConfig({
      open: true,
      showForm: options.showForm,
      listingType: options.listingType ?? 'sos',
    })
  }

  // Sakrivanje sticky filter bara pri skrolovanju prema dolje, prikaz pri skrolovanju prema gore
  useEffect(() => {
    if (homeRole !== 'organizer') return
    const SCROLL_THRESHOLD = 8
    lastScrollY.current = window.scrollY

    function handleScroll() {
      const currentScrollY = Math.max(window.scrollY, 0)

      if (currentScrollY <= 60) {
        setIsHeaderVisible(true)
        lastScrollY.current = currentScrollY
        return
      }

      const delta = currentScrollY - lastScrollY.current
      if (Math.abs(delta) < SCROLL_THRESHOLD) return

      if (delta > 0 && currentScrollY > 140) {
        if (
          !isSearchFocused &&
          !filtersOpen &&
          !cityPickerOpen &&
          !datePickerOpen &&
          viewMode === 'list'
        ) {
          setIsHeaderVisible(false)
        }
      } else if (delta < 0) {
        setIsHeaderVisible(true)
      }

      lastScrollY.current = currentScrollY
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [homeRole, isSearchFocused, filtersOpen, cityPickerOpen, datePickerOpen, viewMode])

  // Učitavanje izvođača (jednom) sa zaštitnim tajmautom od 4s
  useEffect(() => {
    let cancelled = false
    let timeoutId: number | undefined

    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = window.setTimeout(() => {
        reject(new Error('FETCH_TIMEOUT'))
      }, FETCH_TIMEOUT_MS)
    })

    Promise.race([fetchRealPerformers(), timeoutPromise])
      .then((real) => {
        if (!cancelled) setPerformers(withDemoFallback(real))
      })
      .catch((e: unknown) => {
        console.error('Greška pri učitavanju izvođača:', e)
        if (!cancelled) {
          setLoadError(
            e instanceof Error && e.message === 'FETCH_TIMEOUT'
              ? 'Sporija mreža — prikazujemo dostupne profile.'
              : 'Ne možemo učitati izvođače iz baze. Prikazujemo demo profile.',
          )
          setPerformers(withDemoFallback([]))
        }
      })
      .finally(() => {
        if (timeoutId !== undefined) window.clearTimeout(timeoutId)
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
      if (timeoutId !== undefined) window.clearTimeout(timeoutId)
    }
  }, [])

  // Status zauzetosti za izabrani (ili današnji) datum
  useEffect(() => {
    if (!effectiveDate || performers.length === 0) return
    let cancelled = false
    fetchStatusesForDate(performers, effectiveDate)
      .then((m) => {
        if (!cancelled) setStatuses(m)
      })
      .catch((e: unknown) => {
        console.error('Greška pri učitavanju kalendara:', e)
        if (!cancelled) setStatuses(new Map())
      })
    return () => {
      cancelled = true
    }
  }, [performers, effectiveDate])

  // Dostupnost za ovaj vikend (za čip "Slobodni vikend")
  useEffect(() => {
    if (performers.length === 0) return
    let cancelled = false
    fetchFreePerformersForDates(performers, weekendDates)
      .then((ids) => {
        if (!cancelled) setWeekendFreeIds(ids)
      })
      .catch((e: unknown) => {
        console.error('Greška pri provjeri vikend dostupnosti:', e)
        if (!cancelled) setWeekendFreeIds(null)
      })
    return () => {
      cancelled = true
    }
  }, [performers, weekendDates])

  function handleQuickChipSelect(id: QuickChipId) {
    setQuickChip(id)
    if (id === 'all') {
      setOnlyFreeWeekend(false)
      setLineup('all')
      setOnlyOwnSound(false)
    } else if (id === 'weekend') {
      setOnlyFreeWeekend(true)
      setLineup('all')
      setOnlyOwnSound(false)
    } else if (id === 'band') {
      setLineup('band')
      setOnlyFreeWeekend(false)
      setOnlyOwnSound(false)
    } else if (id === 'solo_duo') {
      setLineup('all')
      setOnlyFreeWeekend(false)
      setOnlyOwnSound(false)
    } else if (id === 'dj') {
      setLineup('dj')
      setOnlyFreeWeekend(false)
      setOnlyOwnSound(false)
    } else if (id === 'own_sound') {
      setOnlyOwnSound(true)
      setLineup('all')
      setOnlyFreeWeekend(false)
    }
  }

  const filteredWithDistance = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const parsedMin = minBudget.trim() ? Number(minBudget) : null
    const parsedMax = maxBudget.trim() ? Number(maxBudget) : null
    const list: { performer: PerformerView; distanceKm: number | null }[] = []

    for (const p of performers) {
      if (
        q &&
        !p.fullName.toLowerCase().includes(q) &&
        !(p.repertoire?.toLowerCase().includes(q) ?? false) &&
        !p.city.toLowerCase().includes(q)
      ) {
        continue
      }

      if (onlyFavorites && !favoriteSet.has(p.id)) continue

      if (parsedMin !== null && !Number.isNaN(parsedMin)) {
        if (p.startingPrice == null || p.startingPrice < parsedMin) continue
      }
      if (parsedMax !== null && !Number.isNaN(parsedMax)) {
        if (p.startingPrice == null || p.startingPrice > parsedMax) continue
      }

      let distanceKm: number | null = null
      if (city !== ALL_CITIES_OPTION) {
        const exactMatch = p.city.toLowerCase() === city.toLowerCase()
        if (exactMatch) {
          distanceKm = 0
        } else if (includeNearby) {
          const dist = calculateDistanceKm(city, p.city)
          if (dist === null || dist > NEARBY_RADIUS_KM) continue
          distanceKm = dist
        } else {
          continue
        }
      }

      if (
        genre !== DISCOVERY_GENRES[0] &&
        !p.genres.some((g) => g.toLowerCase() === genre.toLowerCase())
      ) {
        continue
      }

      if (!matchesEventCategory(p, eventCategory)) continue

      if (quickChip === 'solo_duo') {
        if (p.lineupType !== 'solo' && p.lineupType !== 'duo') continue
      } else if (lineup !== 'all' && p.lineupType !== lineup) {
        continue
      }

      if (onlyOwnSound && !p.hasOwnSound) continue

      if (onlyFreeWeekend && weekendFreeIds && !weekendFreeIds.has(p.id)) continue

      list.push({ performer: p, distanceKm })
    }

    if (city !== ALL_CITIES_OPTION && includeNearby) {
      list.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999))
    }

    return list
  }, [
    performers,
    searchQuery,
    minBudget,
    maxBudget,
    onlyFavorites,
    favoriteSet,
    city,
    includeNearby,
    genre,
    eventCategory,
    quickChip,
    lineup,
    onlyOwnSound,
    onlyFreeWeekend,
    weekendFreeIds,
  ])

  const activeFiltersCount =
    (minBudget.trim() || maxBudget.trim() ? 1 : 0) +
    (genre !== DISCOVERY_GENRES[0] ? 1 : 0) +
    (eventCategory !== 'all' ? 1 : 0) +
    (onlyOwnSound ? 1 : 0) +
    (onlyFavorites ? 1 : 0) +
    (onlyFreeWeekend ? 1 : 0) +
    (includeNearby ? 1 : 0)

  function resetFilters() {
    setSearchQuery('')
    setCity(ALL_CITIES_OPTION)
    setIncludeNearby(false)
    setSelectedDate(null)
    setMinBudget('')
    setMaxBudget('')
    setGenre(DISCOVERY_GENRES[0])
    setEventCategory('all')
    setLineup('all')
    setOnlyOwnSound(false)
    setOnlyFavorites(false)
    setOnlyFreeWeekend(false)
    setQuickChip('all')
  }

  return (
    <div>
      {/* 1. Plutajući segmentirani prekidač uloga na vrhu početne stranice */}
      <div className="px-4 pb-0.5 pt-2 md:px-0 md:pt-2.5">
        <div
          role="tablist"
          aria-label="Izbor prikaza"
          className="mx-auto grid w-full max-w-md grid-cols-2 gap-1 rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-1 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_10px_28px_rgba(0,0,0,0.45)] backdrop-blur-xl"
        >
          {ROLE_SWITCH_OPTIONS.map(({ id, label, icon: Icon }) => {
            const active = homeRole === id
            return (
              <motion.button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  setHomeRole(id)
                  setIsHeaderVisible(true)
                }}
                className={`relative flex items-center justify-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                  active ? 'text-slate-950' : 'text-white/65 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="home-role-mode-pill"
                    transition={SPRING_TRANSITION}
                    className={`absolute inset-0 rounded-xl shadow-lg ${
                      id === 'performer'
                        ? 'bg-gradient-to-r from-amber-400 to-orange-500 shadow-amber-500/20'
                        : 'bg-gradient-to-r from-cyan-400 to-blue-600 shadow-cyan-500/20'
                    }`}
                  />
                )}
                <Icon className="relative z-10 h-4 w-4 shrink-0" />
                <span className="relative z-10 whitespace-nowrap">{label}</span>
              </motion.button>
            )
          })}
        </div>
      </div>

      {/* Glatka AnimatePresence tranzicija između "Tražim muziku" i "Ja sam izvođač" */}
      <AnimatePresence mode="wait">
        {homeRole === 'organizer' ? (
          <motion.div
            key="organizer-mode"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
          >
            {/* 2. Kompaktni Hero baner za organizatore */}
            <div className="px-4 pb-0.5 pt-2 md:px-0 md:pt-2.5">
              <section className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#0F141F] via-[#0B111E] to-[#070A10] px-4 py-2.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] sm:px-5 sm:py-3">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-cyan-500/12 blur-3xl"
                />
                <div className="relative flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-0.5">
                    <h1 className="text-base font-bold leading-snug tracking-tight text-white sm:text-lg">
                      Pronađi savršen bend, pjevača ili DJ-a
                    </h1>
                    <p className="max-w-xl text-xs leading-snug text-white/65">
                      Provjeri slobodne termine, poslušaj nastupe i pošalji direktan upit bez
                      provizije.
                    </p>
                  </div>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => openSosModal({ showForm: true, listingType: 'tender' })}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 transition hover:border-cyan-400/65 hover:bg-cyan-500/20 sm:self-auto"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Objavi oglas da tražiš izvođača</span>
                  </motion.button>
                </div>
              </section>
            </div>

            {/* Kompaktni 2-redni sticky filter header */}
            <header
              className={`sticky top-0 z-30 border-b border-white/[0.08] bg-[#070A10]/80 px-4 pb-2 pt-2 backdrop-blur-xl transition-transform duration-300 ease-out md:top-16 md:px-0 md:pt-2 ${
                isHeaderVisible ? 'translate-y-0' : '-translate-y-full pointer-events-none'
              }`}
            >
              {/* 1. red: Jedinstveni search bar sa integrisanim dugmetom Filteri */}
              <div className="flex h-10 items-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.04] pl-3.5 pr-1.5 transition focus-within:border-cyan-500/50 focus-within:ring-2 focus-within:ring-cyan-500/20">
                <Search className="h-4 w-4 shrink-0 text-white/45" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => {
                    setIsSearchFocused(true)
                    setIsHeaderVisible(true)
                  }}
                  onBlur={() => setIsSearchFocused(false)}
                  placeholder="Pretraži izvođača, bend ili repertoar..."
                  aria-label="Pretraži izvođača ili bend"
                  className="w-full min-w-0 bg-transparent text-sm text-white outline-none placeholder:text-white/35"
                />
                {searchQuery && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setSearchQuery('')}
                    aria-label="Obriši pretragu"
                    className="rounded-full p-1 text-white/50 transition hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </motion.button>
                )}

                <span className="h-5 w-px shrink-0 bg-white/[0.08]" aria-hidden="true" />

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setFiltersOpen(true)}
                  aria-expanded={filtersOpen}
                  className={`flex h-8 shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition ${
                    filtersOpen || activeFiltersCount > 0
                      ? 'border border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                      : 'bg-white/[0.05] text-white/80 hover:bg-white/[0.1] hover:text-white'
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Filteri</span>
                  {activeFiltersCount > 0 && (
                    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-gradient-to-r from-cyan-400 to-blue-600 px-1 text-[10px] font-bold text-slate-950 tabular-nums">
                      {activeFiltersCount}
                    </span>
                  )}
                </motion.button>
              </div>

              {/* 2. red: Jedna horizontalna traka — Grad, Datum i brze filter-pilule sa layoutId */}
              <div className="no-scrollbar -mx-4 mt-1.5 flex items-center gap-2 overflow-x-auto px-4 py-0.5 md:mx-0 md:px-0">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setCityPickerOpen(true)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    city !== ALL_CITIES_OPTION
                      ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                      : 'border-white/[0.08] bg-white/[0.04] text-white/80 hover:border-white/15 hover:text-white'
                  }`}
                >
                  <MapPin
                    className={`h-3.5 w-3.5 shrink-0 ${
                      city !== ALL_CITIES_OPTION ? 'text-cyan-400' : 'text-white/50'
                    }`}
                  />
                  <span className="whitespace-nowrap">
                    {city}
                    {city !== ALL_CITIES_OPTION && includeNearby && (
                      <span className="ml-1 tabular-nums text-cyan-200">+80 km</span>
                    )}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setDatePickerOpen(true)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    selectedDate
                      ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                      : 'border-white/[0.08] bg-white/[0.04] text-white/80 hover:border-white/15 hover:text-white'
                  }`}
                >
                  <CalendarDays
                    className={`h-3.5 w-3.5 shrink-0 ${selectedDate ? 'text-cyan-400' : 'text-white/50'}`}
                  />
                  <span className="whitespace-nowrap tabular-nums">
                    {selectedDate ? formatCompactDate(selectedDate) : 'Datum'}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
                </motion.button>

                <span className="h-4 w-px shrink-0 bg-white/10" aria-hidden="true" />

                {QUICK_CHIPS.map((chip) => {
                  const active = quickChip === chip.id
                  return (
                    <motion.button
                      key={chip.id}
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => handleQuickChipSelect(chip.id)}
                      className={`relative shrink-0 rounded-full px-3.5 py-1.5 text-xs transition-colors ${
                        active ? 'font-semibold text-slate-950' : 'font-medium text-white/65 hover:text-white'
                      }`}
                    >
                      {active ? (
                        <motion.span
                          layoutId="quick-filter-active-pill"
                          transition={SPRING_TRANSITION}
                          className="absolute inset-0 rounded-full bg-gradient-to-r from-cyan-400 to-blue-600 shadow-lg shadow-cyan-500/20"
                        />
                      ) : (
                        <span className="absolute inset-0 rounded-full border border-white/[0.08] bg-white/[0.04]" />
                      )}
                      <span className="relative z-10 whitespace-nowrap">{chip.label}</span>
                    </motion.button>
                  )
                })}
              </div>
            </header>

            <div className="space-y-4 px-4 pb-24 pt-3 md:px-0 md:pb-20 md:pt-3">
              {loadError && (
                <p className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-300">
                  {loadError}
                </p>
              )}

              {loading ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  <PerformerCardSkeleton />
                  <PerformerCardSkeleton />
                  <PerformerCardSkeleton />
                </div>
              ) : filteredWithDistance.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 px-6 py-16 text-center shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.04]">
                    <SearchX className="h-7 w-7 text-cyan-400/75" />
                  </span>
                  <div className="space-y-1">
                    <p className="text-base font-semibold text-white">
                      Nema rezultata za zadate filtere
                    </p>
                    <p className="text-xs text-white/55">
                      Pokušaj proširiti pretragu na okolne gradove ili ukloni neke filtere.
                    </p>
                  </div>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={resetFilters}
                    className="mt-2 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 px-4 py-2.5 text-xs font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Poništi sve filtere
                  </motion.button>
                </motion.div>
              ) : (
                <AnimatePresence mode="wait">
                  {viewMode === 'list' ? (
                    <motion.div
                      key="list-view"
                      variants={LIST_STAGGER_VARIANTS}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
                    >
                      {filteredWithDistance.map(({ performer, distanceKm }) => (
                        <PerformerCard
                          key={performer.id}
                          performer={performer}
                          status={effectiveDate ? (statuses.get(performer.id) ?? null) : undefined}
                          distanceKm={distanceKm}
                          isFavorite={isFavorite(performer.id)}
                          onToggleFavorite={toggleFavorite}
                          onOpen={onOpenPerformer}
                        />
                      ))}
                    </motion.div>
                  ) : (
                    <motion.div
                      key="map-view"
                      initial={{ opacity: 0, scale: 0.99 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.99 }}
                      transition={{ duration: 0.22 }}
                    >
                      <Suspense
                        fallback={
                          <div className="flex h-[66vh] min-h-[440px] w-full flex-col items-center justify-center gap-3 rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl md:h-[70vh]">
                            <Loader2 className="h-7 w-7 animate-spin text-cyan-400" />
                            <p className="text-xs font-medium text-white/60">Učitavanje mape...</p>
                          </div>
                        }
                      >
                        <PerformersMap
                          items={filteredWithDistance}
                          selectedCity={city}
                          onOpenPerformer={onOpenPerformer}
                        />
                      </Suspense>
                    </motion.div>
                  )}
                </AnimatePresence>
              )}
            </div>

            {/* Plutajući prekidač "Lista / Mapa" iznad donje navigacije */}
            {!loading && filteredWithDistance.length > 0 && (
              <div className="fixed bottom-20 left-1/2 z-30 -translate-x-1/2 md:bottom-6">
                <div className="flex items-center gap-1 rounded-full border border-white/[0.1] bg-[#0F141F]/90 p-1 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_16px_40px_rgba(0,0,0,0.75)] backdrop-blur-xl">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setViewMode('list')}
                    className={`relative flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                      viewMode === 'list' ? 'text-slate-950' : 'text-white/60 hover:text-white'
                    }`}
                  >
                    {viewMode === 'list' && (
                      <motion.span
                        layoutId="discovery-view-mode-pill"
                        transition={SPRING_TRANSITION}
                        className="absolute inset-0 rounded-full bg-gradient-to-r from-cyan-400 to-blue-600 shadow-lg shadow-cyan-500/20"
                      />
                    )}
                    <List className="relative z-10 h-3.5 w-3.5" />
                    <span className="relative z-10">Lista</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setViewMode('map')}
                    className={`relative flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                      viewMode === 'map' ? 'text-slate-950' : 'text-white/60 hover:text-white'
                    }`}
                  >
                    {viewMode === 'map' && (
                      <motion.span
                        layoutId="discovery-view-mode-pill"
                        transition={SPRING_TRANSITION}
                        className="absolute inset-0 rounded-full bg-gradient-to-r from-cyan-400 to-blue-600 shadow-lg shadow-cyan-500/20"
                      />
                    )}
                    <MapIcon className="relative z-10 h-3.5 w-3.5" />
                    <span className="relative z-10">Mapa</span>
                  </motion.button>
                </div>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="performer-mode"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
          >
            {/* 3. Poseban ekran za muzičare ("Ja sam izvođač") */}
            <Suspense
              fallback={
                <div className="flex min-h-[45vh] items-center justify-center">
                  <Loader2 className="h-7 w-7 animate-spin text-cyan-400" />
                </div>
              }
            >
              <PerformerHomeSection
                onRequireAuth={onRequireAuth}
                onOpenSosModal={openSosModal}
              />
            </Suspense>
          </motion.div>
        )}
      </AnimatePresence>

      <CityPickerModal
        open={cityPickerOpen}
        selectedCity={city}
        onSelect={(picked) => {
          setCity(picked)
          if (picked === ALL_CITIES_OPTION) setIncludeNearby(false)
        }}
        onClose={() => setCityPickerOpen(false)}
      />

      <DatePickerModal
        open={datePickerOpen}
        selectedDate={selectedDate}
        onSelect={setSelectedDate}
        onClose={() => setDatePickerOpen(false)}
      />

      <FilterBottomSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        city={city}
        includeNearby={includeNearby}
        onToggleNearby={() => setIncludeNearby((prev) => !prev)}
        minBudget={minBudget}
        maxBudget={maxBudget}
        onChangeBudget={(min, max) => {
          setMinBudget(min)
          setMaxBudget(max)
        }}
        genre={genre}
        onChangeGenre={setGenre}
        eventCategory={eventCategory}
        onChangeEventCategory={setEventCategory}
        onlyOwnSound={onlyOwnSound}
        onToggleOwnSound={() => {
          setOnlyOwnSound((prev) => {
            const next = !prev
            if (!next && quickChip === 'own_sound') setQuickChip('all')
            return next
          })
        }}
        onlyFavorites={onlyFavorites}
        onToggleFavorites={() => setOnlyFavorites((prev) => !prev)}
        favoritesCount={favoritesCount}
        onlyFreeWeekend={onlyFreeWeekend}
        onToggleFreeWeekend={() => {
          setOnlyFreeWeekend((prev) => {
            const next = !prev
            if (!next && quickChip === 'weekend') setQuickChip('all')
            return next
          })
        }}
        resultsCount={filteredWithDistance.length}
        onResetAll={resetFilters}
      />

      <AnimatePresence>
        {sosModalConfig.open && (
          <Suspense fallback={null}>
            <EmergencyGigsModal
              key={`emergency-gigs-modal-${sosModalConfig.showForm}-${sosModalConfig.listingType}`}
              initialShowForm={sosModalConfig.showForm}
              initialListingType={sosModalConfig.listingType}
              onRequireAuth={onRequireAuth}
              onClose={() => setSosModalConfig((prev) => ({ ...prev, open: false }))}
            />
          </Suspense>
        )}
      </AnimatePresence>
    </div>
  )
}
