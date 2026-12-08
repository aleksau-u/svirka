import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, CalendarCheck2, ChevronLeft, ChevronRight } from 'lucide-react'
import type { CalendarBlock } from '../types/database'
import { formatDateLong, MONTH_NAMES, toISODate, todayISO, WEEKDAY_SHORT } from '../lib/dates'
import { STATUS_COLORS } from './StatusBadge'

interface AvailabilityCalendarProps {
  blocks: CalendarBlock[]
  selectedDate: string | null
  onSelectDate: (date: string) => void
  onBlockedDateClick?: (message: string) => void
  highlighted?: boolean
}

export default function AvailabilityCalendar({
  blocks,
  selectedDate,
  onSelectDate,
  onBlockedDateClick,
  highlighted = false,
}: AvailabilityCalendarProps) {
  const [today] = useState(todayISO)
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })
  const [blockedWarning, setBlockedWarning] = useState<string | null>(null)

  useEffect(() => {
    if (!blockedWarning) return
    const timer = window.setTimeout(() => setBlockedWarning(null), 3500)
    return () => window.clearTimeout(timer)
  }, [blockedWarning])

  const byDate = useMemo(() => {
    const map = new Map<string, CalendarBlock>()
    for (const b of blocks) {
      const existing = map.get(b.event_date)
      if (!existing || (existing.status !== 'booked' && b.status === 'booked')) map.set(b.event_date, b)
    }
    return map
  }, [blocks])

  const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate()
  // Ponedjeljak = 0
  const offset = (new Date(cursor.year, cursor.month, 1).getDay() + 6) % 7
  const cells: (number | null)[] = [
    ...Array<null>(offset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]

  function shiftMonth(delta: number) {
    setCursor((c) => {
      const d = new Date(c.year, c.month + delta, 1)
      return { year: d.getFullYear(), month: d.getMonth() }
    })
    setBlockedWarning(null)
  }

  function handleDayClick(iso: string, isPast: boolean, block: CalendarBlock | undefined) {
    if (isPast) return
    if (block) {
      const msg = 'Izvođač je zauzet tog datuma, odaberite slobodan termin.'
      setBlockedWarning(msg)
      onBlockedDateClick?.(msg)
      return
    }
    setBlockedWarning(null)
    onSelectDate(iso)
  }

  return (
    <div
      className={`rounded-2xl border bg-[#0F141F]/90 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl transition-all duration-300 ${
        highlighted
          ? 'border-cyan-400/70 ring-2 ring-cyan-500/30 shadow-lg shadow-cyan-500/20'
          : 'border-white/[0.08]'
      }`}
    >
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => shiftMonth(-1)}
          aria-label="Prethodni mjesec"
          className="rounded-lg p-1.5 text-white/70 transition hover:bg-white/10 hover:text-cyan-300"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <h3 className="font-semibold tabular-nums">
          {MONTH_NAMES[cursor.month]} {cursor.year}
        </h3>
        <button
          type="button"
          onClick={() => shiftMonth(1)}
          aria-label="Sljedeći mjesec"
          className="rounded-lg p-1.5 text-white/70 transition hover:bg-white/10 hover:text-cyan-300"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1.5 text-center">
        {WEEKDAY_SHORT.map((w) => (
          <div key={w} className="pb-1 text-[11px] font-medium text-white/40">
            {w}
          </div>
        ))}
        {cells.map((day, i) => {
          if (day === null) return <div key={`e${i}`} />
          const iso = toISODate(new Date(cursor.year, cursor.month, day))
          const block = byDate.get(iso)
          const status = block?.status ?? 'free'
          const isPast = iso < today
          const isSelected = selectedDate === iso

          const stateClass = isSelected
            ? 'border-cyan-300 bg-gradient-to-r from-cyan-400 to-blue-600 font-bold text-slate-950 shadow-lg shadow-cyan-500/25'
            : status === 'free'
              ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
              : status === 'booked'
                ? 'border-rose-500/30 bg-rose-500/15 text-rose-400'
                : 'border-sky-400/35 bg-sky-500/15 text-sky-300'

          return (
            <button
              key={iso}
              type="button"
              disabled={isPast}
              onClick={() => handleDayClick(iso, isPast, block)}
              className={`relative aspect-square rounded-lg border text-sm font-medium tabular-nums transition ${stateClass} ${
                isPast ? 'cursor-not-allowed opacity-30' : 'active:scale-95'
              }`}
            >
              {day}
              {iso === today && (
                <span
                  className={`absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full ${
                    isSelected ? 'bg-slate-950' : 'bg-white'
                  }`}
                />
              )}
            </button>
          )
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-white/60">
        {(
          [
            ['free', 'Slobodan'],
            ['booked', 'Zauzet'],
            ['pending', 'U pregovorima'],
          ] as const
        ).map(([key, label]) => (
          <span key={key} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: STATUS_COLORS[key] }} />
            {label}
          </span>
        ))}
      </div>

      {blockedWarning && (
        <div
          role="alert"
          className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-400"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{blockedWarning}</span>
        </div>
      )}

      {selectedDate && !blockedWarning && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 text-xs font-medium text-cyan-200 tabular-nums">
          <CalendarCheck2 className="h-4 w-4 shrink-0 text-cyan-400" />
          <span>
            Izabrani datum: <strong className="text-white">{formatDateLong(selectedDate)}</strong>
          </span>
        </div>
      )}
    </div>
  )
}
