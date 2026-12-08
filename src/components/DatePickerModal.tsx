import { useEffect, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, RotateCcw, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import {
  formatDateShortWithWeekday,
  getThisWeekendDates,
  MONTH_NAMES,
  toISODate,
  todayISO,
  WEEKDAY_SHORT,
} from '../lib/dates'

interface DatePickerModalProps {
  open: boolean
  selectedDate: string | null
  onSelect: (date: string | null) => void
  onClose: () => void
}

const SPRING_TRANSITION = { type: 'spring' as const, stiffness: 400, damping: 30 }

function DatePickerDialog({
  selectedDate,
  onSelect,
  onClose,
}: Omit<DatePickerModalProps, 'open'>) {
  const [today] = useState(todayISO)
  const [cursor, setCursor] = useState(() => {
    const base = selectedDate ? new Date(`${selectedDate}T00:00:00`) : new Date()
    return { year: base.getFullYear(), month: base.getMonth() }
  })

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const weekendDates = getThisWeekendDates()
  const quickDates: { label: string; iso: string }[] = [
    { label: 'Večeras', iso: today },
    ...weekendDates
      .filter((d) => d !== today)
      .map((iso) => ({
        label: formatDateShortWithWeekday(iso),
        iso,
      })),
  ]

  const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate()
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
  }

  function pick(iso: string | null) {
    onSelect(iso)
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Izbor datuma"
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
        className="relative z-10 flex w-full max-w-[420px] flex-col overflow-hidden rounded-t-3xl border border-white/[0.08] bg-[#0F141F]/95 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_24px_60px_rgba(0,0,0,0.85)] backdrop-blur-xl md:rounded-3xl"
      >
        <div className="flex justify-center pt-2.5 md:hidden">
          <span className="h-1 w-10 rounded-full bg-white/15" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-cyan-500/35 bg-cyan-500/15 text-cyan-400">
              <CalendarDays className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-bold tracking-tight text-white">Izaberi datum</h2>
              <p className="text-xs text-white/50">Provjeri dostupnost za taj termin</p>
            </div>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={onClose}
            aria-label="Zatvori izbor datuma"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04] text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </motion.button>
        </div>

        {/* Brzi izbor */}
        <div className="flex flex-wrap gap-1.5 px-5 pt-4">
          {quickDates.map((item) => {
            const active = selectedDate === item.iso
            return (
              <motion.button
                key={item.iso}
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => pick(item.iso)}
                className={`rounded-full border px-3 py-1.5 text-xs tabular-nums transition ${
                  active
                    ? 'border-cyan-400/60 bg-gradient-to-r from-cyan-400 to-blue-600 font-semibold text-slate-950 shadow-md shadow-cyan-500/20'
                    : 'border-white/[0.08] bg-white/[0.04] font-medium text-white/75 hover:border-cyan-500/35 hover:text-cyan-300'
                }`}
              >
                {item.label}
              </motion.button>
            )
          })}
        </div>

        {/* Kalendar */}
        <div className="px-5 py-4">
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Prethodni mjesec"
              className="rounded-lg p-1.5 text-white/70 transition hover:bg-white/10 hover:text-cyan-300"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <h3 className="text-sm font-semibold tabular-nums">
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
              const isPast = iso < today
              const isSelected = selectedDate === iso
              const isToday = iso === today

              return (
                <button
                  key={iso}
                  type="button"
                  disabled={isPast}
                  onClick={() => pick(iso)}
                  className={`relative aspect-square rounded-xl border text-sm font-medium tabular-nums transition ${
                    isSelected
                      ? 'border-cyan-300 bg-gradient-to-r from-cyan-400 to-blue-600 font-bold text-slate-950 shadow-lg shadow-cyan-500/25'
                      : isToday
                        ? 'border-cyan-500/40 bg-cyan-500/12 text-cyan-300 hover:bg-cyan-500/20'
                        : 'border-white/[0.06] bg-white/[0.03] text-white/85 hover:border-cyan-500/35 hover:bg-cyan-500/10'
                  } ${isPast ? 'cursor-not-allowed opacity-25' : 'active:scale-95'}`}
                >
                  {day}
                  {isToday && (
                    <span
                      className={`absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full ${
                        isSelected ? 'bg-slate-950' : 'bg-cyan-400'
                      }`}
                    />
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Footer */}
        {selectedDate && (
          <div className="border-t border-white/[0.08] bg-[#070A10]/80 px-5 py-3 backdrop-blur-xl">
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => pick(null)}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.04] py-2 text-xs font-semibold text-white/75 transition hover:bg-white/[0.08] hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Poništi datum
            </motion.button>
          </div>
        )}
      </motion.div>
    </div>
  )
}

export default function DatePickerModal({
  open,
  selectedDate,
  onSelect,
  onClose,
}: DatePickerModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <DatePickerDialog
          key="date-picker-dialog"
          selectedDate={selectedDate}
          onSelect={onSelect}
          onClose={onClose}
        />
      )}
    </AnimatePresence>
  )
}
