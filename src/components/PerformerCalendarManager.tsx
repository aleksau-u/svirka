import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Lock,
  Trash2,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { formatDateLong, MONTH_NAMES, toISODate, todayISO, WEEKDAY_SHORT } from '../lib/dates'
import { STATUS_COLORS } from './StatusBadge'
import type { CalendarBlock } from '../types/database'

interface PerformerCalendarManagerProps {
  performerId: string
}

const QUICK_LABELS = ['Privatna svirka', 'Klupska svirka', 'Svadba / proslava']

export default function PerformerCalendarManager({ performerId }: PerformerCalendarManagerProps) {
  const [today] = useState(todayISO)
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })

  const [blocks, setBlocks] = useState<CalendarBlock[]>([])
  const [loading, setLoading] = useState(true)
  const [busyDate, setBusyDate] = useState<string | null>(null)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [venueInput, setVenueInput] = useState('')
  const [savingVenue, setSavingVenue] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  useEffect(() => {
    let cancelled = false
    supabase
      .from('calendar_blocks')
      .select('*')
      .eq('performer_id', performerId)
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) {
          setFeedback({ type: 'err', text: `Greška pri učitavanju kalendara: ${error.message}` })
        } else {
          setBlocks(data ?? [])
        }
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [performerId])

  const byDate = useMemo(() => {
    const map = new Map<string, CalendarBlock>()
    for (const b of blocks) {
      const existing = map.get(b.event_date)
      if (!existing || (existing.status !== 'booked' && b.status === 'booked')) {
        map.set(b.event_date, b)
      }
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
    setSelectedDate(null)
    setVenueInput('')
  }

  async function handleDayTap(iso: string) {
    if (busyDate) return
    setFeedback(null)

    const existing = byDate.get(iso)

    // Već blokiran datum
    if (existing) {
      if (existing.booking_id) {
        setSelectedDate(iso)
        setVenueInput(existing.venue_name ?? '')
        return
      }

      setBusyDate(iso)
      const { error } = await supabase
        .from('calendar_blocks')
        .delete()
        .eq('id', existing.id)
        .eq('performer_id', performerId)

      if (error) {
        setFeedback({ type: 'err', text: `Nije moguće osloboditi datum: ${error.message}` })
      } else {
        setBlocks((prev) => prev.filter((b) => b.id !== existing.id))
        if (selectedDate === iso) {
          setSelectedDate(null)
          setVenueInput('')
        }
        setFeedback({ type: 'ok', text: `${formatDateLong(iso)} je ponovo slobodan.` })
      }
      setBusyDate(null)
      return
    }

    // Slobodan datum → 1-tap blokada
    setBusyDate(iso)
    const { data, error } = await supabase
      .from('calendar_blocks')
      .insert({
        performer_id: performerId,
        event_date: iso,
        status: 'booked',
        venue_name: null,
      })
      .select('*')
      .single()

    if (error) {
      setFeedback({ type: 'err', text: `Nije moguće blokirati datum: ${error.message}` })
    } else if (data) {
      setBlocks((prev) => [...prev, data])
      setSelectedDate(iso)
      setVenueInput('')
      setFeedback({ type: 'ok', text: `${formatDateLong(iso)} označen kao zauzet.` })
    }
    setBusyDate(null)
  }

  async function handleSaveVenue(e?: FormEvent, overrideName?: string) {
    e?.preventDefault()
    if (!selectedDate) return
    const block = byDate.get(selectedDate)
    if (!block || block.booking_id) return

    const nextName = (overrideName ?? venueInput).trim() || null
    setSavingVenue(true)
    setFeedback(null)

    const { data, error } = await supabase
      .from('calendar_blocks')
      .update({ venue_name: nextName })
      .eq('id', block.id)
      .eq('performer_id', performerId)
      .select('*')
      .single()

    if (error) {
      setFeedback({ type: 'err', text: `Greška pri čuvanju napomene: ${error.message}` })
    } else if (data) {
      setBlocks((prev) => prev.map((b) => (b.id === data.id ? data : b)))
      setVenueInput(data.venue_name ?? '')
      setFeedback({ type: 'ok', text: 'Napomena za termin je sačuvana.' })
    }
    setSavingVenue(false)
  }

  const selectedBlock = selectedDate ? byDate.get(selectedDate) : undefined

  const monthPrefix = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}-`
  const bookedCountInMonth = blocks.filter(
    (b) => b.event_date.startsWith(monthPrefix) && b.status === 'booked',
  ).length

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
        <div className="mb-1 flex items-center justify-between">
          <h2 className="text-base font-semibold">1-Tap Kalendar</h2>
          <span className="text-xs text-white/55 tabular-nums">
            Zauzeto ovog mjeseca: <strong className="text-cyan-300">{bookedCountInMonth}</strong>
          </span>
        </div>
        <p className="mb-4 text-xs text-white/55">
          Dodirni slobodan datum da ga odmah označiš kao zauzet, ili zauzet da ga oslobodiš.
        </p>

        {/* Navigacija mjeseca */}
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

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />
          </div>
        ) : (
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
              const isBusy = busyDate === iso
              const isLocked = Boolean(block?.booking_id)

              const stateClass =
                status === 'free'
                  ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                  : status === 'booked'
                    ? 'border-rose-500/35 bg-rose-500/15 text-rose-400'
                    : 'border-sky-400/35 bg-sky-500/15 text-sky-300'

              return (
                <button
                  key={iso}
                  type="button"
                  disabled={busyDate !== null}
                  onClick={() => void handleDayTap(iso)}
                  aria-label={`${formatDateLong(iso)} — ${
                    status === 'free' ? 'Slobodan' : status === 'booked' ? 'Zauzet' : 'U pregovorima'
                  }`}
                  className={`relative flex aspect-square items-center justify-center rounded-lg border text-sm font-medium tabular-nums transition active:scale-95 disabled:cursor-wait ${stateClass} ${
                    isSelected ? 'ring-2 ring-cyan-400/75' : ''
                  } ${isPast ? 'opacity-40' : ''}`}
                >
                  {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : day}
                  {isLocked && (
                    <Lock className="absolute right-1 top-1 h-2.5 w-2.5 opacity-80" />
                  )}
                  {iso === today && (
                    <span className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-white" />
                  )}
                </button>
              )
            })}
          </div>
        )}

        {/* Legenda */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-white/60">
          {(
            [
              ['free', 'Slobodan'],
              ['booked', 'Zauzet'],
              ['pending', 'U pregovorima'],
            ] as const
          ).map(([key, label]) => (
            <span key={key} className="flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: STATUS_COLORS[key] }}
              />
              {label}
            </span>
          ))}
        </div>
      </div>

      {/* Inline detalji / opciona napomena za upravo blokiran ili zaključan datum */}
      {selectedDate && selectedBlock && (
        <div className="rounded-2xl border border-rose-500/30 bg-[#0F141F]/90 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-semibold tabular-nums">{formatDateLong(selectedDate)}</p>
              <p
                className={`text-xs ${
                  selectedBlock.status === 'booked' ? 'text-rose-400' : 'text-sky-300'
                }`}
              >
                {selectedBlock.status === 'booked' ? 'Zauzet termin' : 'U pregovorima'}
                {selectedBlock.venue_name ? ` · ${selectedBlock.venue_name}` : ''}
              </p>
            </div>
            {!selectedBlock.booking_id && (
              <button
                type="button"
                onClick={() => void handleDayTap(selectedDate)}
                disabled={busyDate !== null}
                className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 py-1.5 text-xs text-white/75 transition hover:bg-white/10"
              >
                <Trash2 className="h-3.5 w-3.5" /> Oslobodi
              </button>
            )}
          </div>

          {selectedBlock.booking_id ? (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-white/60">
              <Lock className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
              Ovaj termin je vezan za prihvaćen upit na Svirci i ne može se ručno obrisati.
            </p>
          ) : (
            <form onSubmit={handleSaveVenue} className="mt-3 space-y-2.5">
              <label className="block">
                <span className="mb-1 block text-xs text-white/60">
                  Naziv lokala ili napomena (opciono)
                </span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={venueInput}
                    onChange={(e) => setVenueInput(e.target.value)}
                    placeholder="npr. Privatna svirka ili Club X"
                    className="min-w-0 flex-1 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-sm outline-none transition placeholder:text-white/30 focus:border-cyan-500/50 focus:ring-2 focus:ring-cyan-500/20"
                  />
                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.96 }}
                    disabled={savingVenue}
                    className="flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition disabled:opacity-50"
                  >
                    {savingVenue ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Check className="h-3.5 w-3.5" />
                    )}
                    Sačuvaj
                  </motion.button>
                </div>
              </label>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_LABELS.map((label) => (
                  <button
                    key={label}
                    type="button"
                    disabled={savingVenue}
                    onClick={() => {
                      setVenueInput(label)
                      void handleSaveVenue(undefined, label)
                    }}
                    className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[11px] text-white/75 transition hover:border-cyan-500/40 hover:text-cyan-300"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </form>
          )}
        </div>
      )}

      {feedback && (
        <p
          className={`rounded-xl border px-3 py-2 text-xs font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400'
              : 'border-rose-500/30 bg-rose-500/15 text-rose-400'
          }`}
        >
          {feedback.text}
        </p>
      )}
    </div>
  )
}
