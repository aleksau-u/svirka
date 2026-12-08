import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Globe2, MapPin, Search, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { ALL_CITIES_OPTION, LOCATIONS_BY_COUNTRY } from '../data/locations'

interface CityPickerModalProps {
  open: boolean
  selectedCity: string
  onSelect: (city: string) => void
  onClose: () => void
}

const SPRING_TRANSITION = { type: 'spring' as const, stiffness: 400, damping: 30 }

function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
}

function getInitialCountry(selectedCity: string): string {
  const matched = LOCATIONS_BY_COUNTRY.find((g) =>
    g.cities.some((c) => c.toLowerCase() === selectedCity.toLowerCase()),
  )
  return matched?.shortLabel ?? LOCATIONS_BY_COUNTRY[0].shortLabel
}

function CityPickerDialog({
  selectedCity,
  onSelect,
  onClose,
}: Omit<CityPickerModalProps, 'open'>) {
  const [query, setQuery] = useState('')
  const [activeCountry, setActiveCountry] = useState(() => getInitialCountry(selectedCity))
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => inputRef.current?.focus(), 120)
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  const normalizedQuery = normalizeText(query)

  const visibleCities = useMemo(() => {
    if (normalizedQuery) {
      const results: { city: string; countryShort: string }[] = []
      for (const group of LOCATIONS_BY_COUNTRY) {
        for (const c of group.cities) {
          if (
            normalizeText(c).includes(normalizedQuery) ||
            normalizeText(group.country).includes(normalizedQuery) ||
            normalizeText(group.shortLabel).includes(normalizedQuery)
          ) {
            results.push({ city: c, countryShort: group.shortLabel })
          }
        }
      }
      return results
    }

    const group =
      LOCATIONS_BY_COUNTRY.find((g) => g.shortLabel === activeCountry) ?? LOCATIONS_BY_COUNTRY[0]
    return group.cities.map((c) => ({ city: c, countryShort: group.shortLabel }))
  }, [normalizedQuery, activeCountry])

  function pick(city: string) {
    onSelect(city)
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Izbor grada"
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
        initial={{ opacity: 0, y: 40, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 32, scale: 0.98 }}
        transition={SPRING_TRANSITION}
        className="relative z-10 flex max-h-[85vh] w-full max-w-[520px] flex-col overflow-hidden rounded-t-3xl border border-white/[0.08] bg-[#0F141F]/95 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_24px_60px_rgba(0,0,0,0.85)] backdrop-blur-xl md:rounded-3xl"
      >
        {/* Drag handle on mobile */}
        <div className="flex justify-center pt-2.5 md:hidden">
          <span className="h-1 w-10 rounded-full bg-white/15" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-cyan-500/35 bg-cyan-500/15 text-cyan-400">
              <MapPin className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-bold tracking-tight text-white">Izaberi grad</h2>
              <p className="text-xs text-white/50">Region i dijaspora</p>
            </div>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={onClose}
            aria-label="Zatvori"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04] text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </motion.button>
        </div>

        {/* Search bar */}
        <div className="px-5 pt-3.5">
          <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 transition focus-within:border-cyan-500/50 focus-within:ring-2 focus-within:ring-cyan-500/20">
            <Search className="h-4 w-4 shrink-0 text-white/45" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Pretraži grad (npr. Sarajevo, Beograd, Budva)..."
              className="w-full bg-transparent py-2.5 text-sm text-white outline-none placeholder:text-white/35"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Obriši pretragu grada"
                className="rounded-full p-1 text-white/50 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Svi gradovi quick row */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.985 }}
            onClick={() => pick(ALL_CITIES_OPTION)}
            className={`mt-2.5 flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${
              selectedCity === ALL_CITIES_OPTION
                ? 'border-cyan-500/45 bg-cyan-500/15 text-white'
                : 'border-white/[0.08] bg-white/[0.03] text-white/80 hover:bg-white/[0.06]'
            }`}
          >
            <span className="flex items-center gap-2">
              <Globe2 className="h-4 w-4 text-cyan-400" />
              {ALL_CITIES_OPTION}
            </span>
            {selectedCity === ALL_CITIES_OPTION && (
              <Check className="h-4 w-4 text-cyan-400" />
            )}
          </motion.button>
        </div>

        {/* Country tabs (hidden while actively searching) */}
        {!normalizedQuery && (
          <div className="no-scrollbar mt-2 flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-white/[0.08] px-5 py-2">
            {LOCATIONS_BY_COUNTRY.map((group) => {
              const active = activeCountry === group.shortLabel
              return (
                <motion.button
                  key={group.shortLabel}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setActiveCountry(group.shortLabel)}
                  className={`relative shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active ? 'text-slate-950' : 'text-white/60 hover:text-white/85'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="city-picker-country-tab"
                      transition={SPRING_TRANSITION}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-cyan-400 to-blue-600 shadow-lg shadow-cyan-500/20"
                    />
                  )}
                  <span className="relative z-10">{group.shortLabel}</span>
                </motion.button>
              )
            })}
          </div>
        )}

        {/* Cities list */}
        <div className="flex-1 overflow-y-auto px-5 py-3.5">
          {visibleCities.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-white/60">
                Nema grada za „{query.trim()}“
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {visibleCities.map(({ city, countryShort }) => {
                const isSelected = selectedCity.toLowerCase() === city.toLowerCase()
                return (
                  <motion.button
                    key={`${countryShort}-${city}`}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => pick(city)}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition ${
                      isSelected
                        ? 'border-cyan-500/45 bg-cyan-500/15 font-semibold text-white'
                        : 'border-white/[0.08] bg-white/[0.03] text-white/80 hover:border-cyan-500/30 hover:bg-white/[0.06]'
                    }`}
                  >
                    <span className="truncate">{city}</span>
                    {normalizedQuery ? (
                      <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-white/60">
                        {countryShort}
                      </span>
                    ) : isSelected ? (
                      <Check className="h-4 w-4 shrink-0 text-cyan-400" />
                    ) : null}
                  </motion.button>
                )
              })}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  )
}

export default function CityPickerModal({
  open,
  selectedCity,
  onSelect,
  onClose,
}: CityPickerModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <CityPickerDialog
          key="city-picker-dialog"
          selectedCity={selectedCity}
          onSelect={onSelect}
          onClose={onClose}
        />
      )}
    </AnimatePresence>
  )
}
