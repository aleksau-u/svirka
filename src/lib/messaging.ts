import type { UserRole } from '../types/database'

/** Normalizuje broj telefona u cifre sa pozivnim brojem (bez + i razmaka) */
export function normalizePhoneDigits(phone: string | null | undefined): string | null {
  if (!phone) return null
  const trimmed = phone.trim()
  if (!trimmed) return null
  let digits = trimmed.replace(/\D/g, '')
  if (digits.startsWith('00')) {
    digits = digits.slice(2)
  }
  return digits.length >= 6 ? digits : null
}

/** Generiše direktan WhatsApp link sa unaprijed popunjenom porukom */
export function buildWhatsAppUrl(phone: string | null | undefined, message?: string): string | null {
  const digits = normalizePhoneDigits(phone)
  if (!digits) return null
  const base = `https://wa.me/${digits}`
  return message ? `${base}?text=${encodeURIComponent(message)}` : base
}

/** Generiše direktan Viber link za chat */
export function buildViberUrl(phone: string | null | undefined): string | null {
  const digits = normalizePhoneDigits(phone)
  if (!digits) return null
  return `viber://chat?number=%2B${digits}`
}

/** Formatira Postgres TIME vrijednost ("21:00:00") u "21:00" */
export function formatTimeShort(time: string | null | undefined): string | null {
  if (!time) return null
  const parts = time.split(':')
  if (parts.length < 2) return time
  return `${parts[0].padStart(2, '0')}:${parts[1].padStart(2, '0')}`
}

export function buildBookingConfirmMessage(params: {
  role: UserRole
  counterpartRole?: UserRole
  venueName: string
  performerName?: string
  dateLabel: string
  startTime?: string | null
}): string {
  const timePart = params.startTime ? ` u ${formatTimeShort(params.startTime)}` : ''
  const isPrivateEvent =
    params.role === 'client' || (params.role === 'performer' && params.counterpartRole === 'client')
  const eventContext = isPrivateEvent
    ? `za proslavu (${params.venueName})`
    : `u lokalu ${params.venueName}`

  if (params.role === 'performer') {
    return `Zdravo! Prihvatio/la sam vaš upit za svirku ${eventContext} dana ${params.dateLabel}${timePart} preko Svirka aplikacije. Javljam se da dogovorimo detalje!`
  }
  const greet = params.performerName ? `Zdravo ${params.performerName}!` : 'Zdravo!'
  return `${greet} Hvala na prihvatanju upita za svirku ${eventContext} dana ${params.dateLabel}${timePart} preko Svirka aplikacije. Javljam se da potvrdimo detalje!`
}

export function buildBookingReminderMessage(params: {
  performerName: string
  dateLabel: string
  city: string
  appUrl: string
}): string {
  return `Zdravo ${params.performerName}, poslao sam ti upit za svirku preko aplikacije Svirka za datum ${params.dateLabel} u gradu ${params.city}. Pogledaj detalje na: ${params.appUrl}`
}

export function buildSosReplyMessage(params: {
  venueName?: string
  city: string
  dateLabel: string
  listingType?: 'sos' | 'tender'
  eventType?: string | null
}): string {
  const venuePart = params.venueName ? ` (${params.venueName})` : ''
  if (params.listingType === 'tender') {
    const eventPart = params.eventType ? ` za ${params.eventType}` : ' za proslavu'
    return `Zdravo! Javljam se povodom oglasa${eventPart}${venuePart} u gradu ${params.city}, datum ${params.dateLabel}, objavljenog na Svirka aplikaciji. Slobodan/na sam za nastup!`
  }
  return `Zdravo! Javljam se povodom hitnog SOS oglasa${venuePart} za ${params.city}, ${params.dateLabel}, objavljenog na Svirka aplikaciji. Slobodan/na sam za svirku!`
}
