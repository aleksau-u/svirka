import type { CalendarBlockStatus } from '../types/database'

export const STATUS_COLORS = {
  free: '#34D399',
  booked: '#F43F5E',
  pending: '#38BDF8',
} as const

const STATUS_STYLES = {
  free: {
    label: 'Slobodan',
    pill: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400',
    dot: 'bg-emerald-400',
  },
  booked: {
    label: 'Zauzet',
    pill: 'border-rose-500/35 bg-rose-500/15 text-rose-400',
    dot: 'bg-rose-500',
  },
  pending: {
    label: 'U pregovorima',
    pill: 'border-sky-400/35 bg-sky-500/15 text-sky-300',
    dot: 'bg-sky-400',
  },
} as const

export default function StatusBadge({ status }: { status: CalendarBlockStatus | null }) {
  const key = status ?? 'free'
  const meta = STATUS_STYLES[key]
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold backdrop-blur-md ${meta.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  )
}
