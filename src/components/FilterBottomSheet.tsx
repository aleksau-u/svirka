import { useEffect } from 'react'
import {
  Banknote,
  CalendarCheck2,
  Compass,
  Heart,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { ALL_CITIES_OPTION } from '../data/locations'
import { DISCOVERY_GENRES } from '../lib/performers'

export type EventCategory = 'all' | 'club' | 'wedding' | 'private' | 'lounge'

const EVENT_CATEGORY_OPTIONS: { value: EventCategory; label: string }[] = [
  { value: 'all', label: 'Svi događaji' },
  { value: 'club', label: 'Klub / Kafana' },
  { value: 'wedding', label: 'Svadba / Veselje' },
  { value: 'private', label: 'Privatna proslava' },
  { value: 'lounge', label: 'Restoran / Terasa' },
]

const BUDGET_PRESETS: { label: string; min: string; max: string }[] = [
  { label: 'Bilo koji', min: '', max: '' },
  { label: 'Do 200 €', min: '', max: '200' },
  { label: '200 – 450 €', min: '200', max: '450' },
  { label: '450+ €', min: '450', max: '' },
]

interface FilterBottomSheetProps {
  open: boolean
  onClose: () => void
  city: string
  includeNearby: boolean
  onToggleNearby: () => void
  minBudget: string
  maxBudget: string
  onChangeBudget: (min: string, max: string) => void
  genre: string
  onChangeGenre: (genre: string) => void
  eventCategory: EventCategory
  onChangeEventCategory: (category: EventCategory) => void
  onlyOwnSound: boolean
  onToggleOwnSound: () => void
  onlyFavorites: boolean
  onToggleFavorites: () => void
  favoritesCount: number
  onlyFreeWeekend: boolean
  onToggleFreeWeekend: () => void
  resultsCount: number
  onResetAll: () => void
}

export default function FilterBottomSheet({
  open,
  onClose,
  city,
  includeNearby,
  onToggleNearby,
  minBudget,
  maxBudget,
  onChangeBudget,
  genre,
  onChangeGenre,
  eventCategory,
  onChangeEventCategory,
  onlyOwnSound,
  onToggleOwnSound,
  onlyFavorites,
  onToggleFavorites,
  favoritesCount,
  onlyFreeWeekend,
  onToggleFreeWeekend,
  resultsCount,
  onResetAll,
}: FilterBottomSheetProps) {
  useEffect(() => {
    if (!open) return
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  const hasSpecificCity = city !== ALL_CITIES_OPTION

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Filteri pretrage"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 44, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 36, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="relative z-10 flex max-h-[88vh] w-full max-w-[520px] flex-col overflow-hidden rounded-t-3xl border border-white/[0.08] bg-[#0F141F]/95 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_24px_60px_rgba(0,0,0,0.85)] backdrop-blur-xl md:rounded-3xl"
          >
            {/* Mobile drag bar */}
            <div className="flex justify-center pt-2.5 md:hidden">
              <span className="h-1 w-10 rounded-full bg-white/15" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-cyan-500/35 bg-cyan-500/15 text-cyan-400">
                  <SlidersHorizontal className="h-4 w-4" />
                </span>
                <h2 className="text-base font-bold tracking-tight text-white">Filteri</h2>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={onClose}
                aria-label="Zatvori filtere"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04] text-white/70 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </motion.button>
            </div>

            {/* Content */}
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
              {/* 1. Opseg budžeta */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white/55">
                    <Banknote className="h-3.5 w-3.5 text-cyan-400" />
                    Opseg budžeta (€)
                  </p>
                  {(minBudget || maxBudget) && (
                    <button
                      type="button"
                      onClick={() => onChangeBudget('', '')}
                      className="text-[11px] font-medium text-cyan-400 transition hover:text-cyan-300"
                    >
                      Očisti
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {BUDGET_PRESETS.map((preset) => {
                    const active = minBudget === preset.min && maxBudget === preset.max
                    return (
                      <motion.button
                        key={preset.label}
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => onChangeBudget(preset.min, preset.max)}
                        className={`rounded-full border px-3 py-1.5 text-xs tabular-nums transition ${
                          active
                            ? 'border-cyan-400/60 bg-gradient-to-r from-cyan-400 to-blue-600 font-semibold text-slate-950 shadow-md shadow-cyan-500/20'
                            : 'border-white/[0.08] bg-white/[0.04] font-medium text-white/75 hover:bg-white/[0.08]'
                        }`}
                      >
                        {preset.label}
                      </motion.button>
                    )
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="mb-1 block text-[11px] text-white/50">Minimalno (€)</span>
                    <input
                      type="number"
                      min={0}
                      step={50}
                      inputMode="numeric"
                      value={minBudget}
                      onChange={(e) => onChangeBudget(e.target.value, maxBudget)}
                      placeholder="npr. 150"
                      className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-sm tabular-nums text-white outline-none transition placeholder:text-white/30 focus:border-cyan-500/50 focus:ring-2 focus:ring-cyan-500/20"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[11px] text-white/50">Maksimalno (€)</span>
                    <input
                      type="number"
                      min={0}
                      step={50}
                      inputMode="numeric"
                      value={maxBudget}
                      onChange={(e) => onChangeBudget(minBudget, e.target.value)}
                      placeholder="npr. 600"
                      className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-sm tabular-nums text-white outline-none transition placeholder:text-white/30 focus:border-cyan-500/50 focus:ring-2 focus:ring-cyan-500/20"
                    />
                  </label>
                </div>
              </section>

              {/* 2. Žanrovi kao uredni čipovi */}
              <section className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-white/55">
                  Žanrovi
                </p>
                <div className="flex flex-wrap gap-2">
                  {DISCOVERY_GENRES.map((g) => {
                    const active = genre === g
                    return (
                      <motion.button
                        key={g}
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => onChangeGenre(g)}
                        className={`rounded-full border px-3.5 py-1.5 text-xs transition ${
                          active
                            ? 'border-cyan-400/60 bg-gradient-to-r from-cyan-400 to-blue-600 font-semibold text-slate-950 shadow-md shadow-cyan-500/20'
                            : 'border-white/[0.08] bg-white/[0.04] font-medium text-white/75 hover:bg-white/[0.08]'
                        }`}
                      >
                        {g}
                      </motion.button>
                    )
                  })}
                </div>
              </section>

              {/* 3. Tip događaja */}
              <section className="space-y-2.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white/55">
                  <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
                  Tip događaja
                </p>
                <div className="flex flex-wrap gap-2">
                  {EVENT_CATEGORY_OPTIONS.map((opt) => {
                    const active = eventCategory === opt.value
                    return (
                      <motion.button
                        key={opt.value}
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => onChangeEventCategory(opt.value)}
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                          active
                            ? 'border-cyan-500/45 bg-cyan-500/15 font-semibold text-cyan-300'
                            : 'border-white/[0.08] bg-white/[0.04] text-white/75 hover:bg-white/[0.08]'
                        }`}
                      >
                        {opt.label}
                      </motion.button>
                    )
                  })}
                </div>
              </section>

              {/* 4. Prekidač za okolinu do 80 km */}
              <section className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/15 text-cyan-400">
                      <Compass className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white">
                        Okolina do <span className="tabular-nums">80</span> km
                      </p>
                      <p className="mt-0.5 text-xs text-white/55">
                        {hasSpecificCity
                          ? `Uključuje izvođače u krugu 80 km od grada ${city}.`
                          : 'Izaberi grad na vrhu da bi pretraga okoline bila aktivna.'}
                      </p>
                    </div>
                  </div>
                  <motion.button
                    type="button"
                    role="switch"
                    aria-checked={includeNearby}
                    whileTap={{ scale: 0.94 }}
                    onClick={onToggleNearby}
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
                      includeNearby
                        ? 'border-cyan-300 bg-cyan-400'
                        : 'border-white/15 bg-white/10'
                    }`}
                  >
                    <motion.span
                      layout
                      transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                      className={`inline-block h-5 w-5 rounded-full shadow ${
                        includeNearby ? 'translate-x-6 bg-slate-950' : 'translate-x-1 bg-white'
                      }`}
                    />
                  </motion.button>
                </div>
              </section>

              {/* Dodatni uslovi */}
              <section className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-white/55">
                  Dodatni uslovi
                </p>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  aria-pressed={onlyFreeWeekend}
                  onClick={onToggleFreeWeekend}
                  className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-sm font-medium transition ${
                    onlyFreeWeekend
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                      : 'border-white/[0.08] bg-white/[0.03] text-white/80 hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <CalendarCheck2 className="h-4 w-4" />
                    Slobodni ovaj vikend
                  </span>
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      onlyFreeWeekend ? 'bg-emerald-400' : 'bg-white/20'
                    }`}
                  />
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  aria-pressed={onlyOwnSound}
                  onClick={onToggleOwnSound}
                  className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-sm font-medium transition ${
                    onlyOwnSound
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                      : 'border-white/[0.08] bg-white/[0.03] text-white/80 hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Volume2 className="h-4 w-4" />
                    Sopstveno ozvučenje
                  </span>
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      onlyOwnSound ? 'bg-emerald-400' : 'bg-white/20'
                    }`}
                  />
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  aria-pressed={onlyFavorites}
                  onClick={onToggleFavorites}
                  className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-sm font-medium transition ${
                    onlyFavorites
                      ? 'border-rose-500/45 bg-rose-500/15 text-rose-400'
                      : 'border-white/[0.08] bg-white/[0.03] text-white/80 hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Heart className={`h-4 w-4 ${onlyFavorites ? 'fill-rose-500 text-rose-500' : ''}`} />
                    Samo sačuvani (<span className="tabular-nums">{favoritesCount}</span>)
                  </span>
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      onlyFavorites ? 'bg-rose-500' : 'bg-white/20'
                    }`}
                  />
                </motion.button>
              </section>
            </div>

            {/* Fiksni donji bar */}
            <div className="flex items-center gap-2.5 border-t border-white/[0.08] bg-[#070A10]/85 px-5 py-3.5 backdrop-blur-xl">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={onResetAll}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-white/80 transition hover:bg-white/[0.08] hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Poništi
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={onClose}
                className="flex-1 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
              >
                Prikaži rezultate (<span className="tabular-nums">{resultsCount}</span>)
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
