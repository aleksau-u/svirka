export interface BookingICSInput {
  id: string
  eventDate: string // YYYY-MM-DD
  startTime?: string | null // HH:MM ili HH:MM:SS
  titleName: string // ime organizatora/lokala ili izvođača
  location: string // grad događaja
  offeredPrice?: number | null
  contactPhone?: string | null
  message?: string | null
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function formatLocalDateTime(date: Date): string {
  return (
    `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}` +
    `T${pad2(date.getHours())}${pad2(date.getMinutes())}${pad2(date.getSeconds())}`
  )
}

function formatUtcStamp(date: Date): string {
  return (
    `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}` +
    `T${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}${pad2(date.getUTCSeconds())}Z`
  )
}

function escapeICSText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
}

function parseStartTime(startTime?: string | null): { hours: number; minutes: number } {
  if (startTime) {
    const match = /^(\d{1,2}):(\d{2})/.exec(startTime.trim())
    if (match) {
      const hours = Number(match[1])
      const minutes = Number(match[2])
      if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
        return { hours, minutes }
      }
    }
  }
  // Podrazumijevano vrijeme nastupa: 21:00
  return { hours: 21, minutes: 0 }
}

/** Kreira standardni RFC 5545 iCalendar (.ics) sadržaj za prihvaćenu svirku. */
export function buildBookingICS(input: BookingICSInput): string {
  const [year, month, day] = input.eventDate.split('-').map(Number)
  const { hours, minutes } = parseStartTime(input.startTime)

  const startDate = new Date(year, month - 1, day, hours, minutes, 0)
  // Podrazumijevano trajanje 4h (za 21:00 → 01:00 narednog dana)
  const endDate = new Date(startDate.getTime() + 4 * 60 * 60 * 1000)

  const summary = `Svirka: ${input.titleName.trim() || 'Zakazan nastup'}`

  const descLines: string[] = []
  if (input.offeredPrice != null) {
    descLines.push(`Dogovorena cijena: ${input.offeredPrice} €`)
  }
  if (input.contactPhone?.trim()) {
    descLines.push(`Kontakt telefon: ${input.contactPhone.trim()}`)
  }
  if (input.message?.trim()) {
    descLines.push(`Napomena / trajanje: ${input.message.trim()}`)
  }
  descLines.push('Zakazano preko Svirka.app')

  const uid = `svirka-${input.id}@svirka.app`
  const dtStamp = formatUtcStamp(new Date())
  const dtStart = formatLocalDateTime(startDate)
  const dtEnd = formatLocalDateTime(endDate)

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Svirka.app//Booking Calendar//SR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${escapeICSText(uid)}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeICSText(summary)}`,
    `LOCATION:${escapeICSText(input.location.trim())}`,
    `DESCRIPTION:${escapeICSText(descLines.join('\n'))}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:-P1D',
    `DESCRIPTION:${escapeICSText(`Podsjetnik: ${summary} sutra`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]

  return `${lines.join('\r\n')}\r\n`
}

/** Generiše i pokreće preuzimanje .ics fajla (`svirka-{datum}.ics`). */
export function downloadBookingICS(input: BookingICSInput): void {
  const icsContent = buildBookingICS(input)
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = url
  link.download = `svirka-${input.eventDate}.ics`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
