/** YYYY-MM-DD u lokalnoj vremenskoj zoni */
export function toISODate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function todayISO(): string {
  return toISODate(new Date())
}

export function addDays(base: Date, days: number): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate())
  d.setDate(d.getDate() + days)
  return d
}

export const MONTH_NAMES = [
  'Januar',
  'Februar',
  'Mart',
  'April',
  'Maj',
  'Jun',
  'Jul',
  'Avgust',
  'Septembar',
  'Oktobar',
  'Novembar',
  'Decembar',
]

export const WEEKDAY_SHORT = ['Pon', 'Uto', 'Sri', 'Čet', 'Pet', 'Sub', 'Ned']

export const MONTH_SHORT = [
  'jan',
  'feb',
  'mar',
  'apr',
  'maj',
  'jun',
  'jul',
  'avg',
  'sep',
  'okt',
  'nov',
  'dec',
]

export function formatDateLong(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return `${d}. ${MONTH_NAMES[m - 1].toLowerCase()} ${y}.`
}

/** Formatira YYYY-MM-DD u kratki oblik sa danom, npr. "Sub, 19. dec" */
export function formatDateShortWithWeekday(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  const weekday = WEEKDAY_SHORT[(date.getDay() + 6) % 7]
  const month = MONTH_SHORT[m - 1] ?? ''
  return `${weekday}, ${d}. ${month}`
}

/** Vraća datume predstojećeg/tekućeg vikenda (petak i subota; subotom sub+ned; nedjeljom ned) */
export function getThisWeekendDates(base: Date = new Date()): string[] {
  const day = base.getDay() // 0 = Ned, 1 = Pon, ..., 5 = Pet, 6 = Sub
  if (day === 0) {
    return [toISODate(base)]
  }
  if (day === 6) {
    return [toISODate(base), toISODate(addDays(base, 1))]
  }
  const daysToFriday = 5 - day
  return [toISODate(addDays(base, daysToFriday)), toISODate(addDays(base, daysToFriday + 1))]
}
