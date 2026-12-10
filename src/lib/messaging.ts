import type { UserRole } from '../types/database'

export interface RegionalCountryOption {
  code: '387' | '382' | '381' | '385' | '386' | '389'
  flag: string
  name: string
  placeholder: string
}

export const REGIONAL_COUNTRIES: readonly RegionalCountryOption[] = [
  { code: '387', flag: '🇧🇦', name: 'BiH', placeholder: '65 123 456' },
  { code: '382', flag: '🇲🇪', name: 'Crna Gora', placeholder: '67 123 456' },
  { code: '381', flag: '🇷🇸', name: 'Srbija', placeholder: '60 123 4567' },
  { code: '385', flag: '🇭🇷', name: 'Hrvatska', placeholder: '91 123 4567' },
  { code: '386', flag: '🇸🇮', name: 'Slovenija', placeholder: '40 123 456' },
  { code: '389', flag: '🇲🇰', name: 'Sj. Makedonija', placeholder: '70 123 456' },
] as const

export type RegionalCountryCode = RegionalCountryOption['code']

const REGIONAL_CODE_LIST: RegionalCountryCode[] = REGIONAL_COUNTRIES.map((c) => c.code)

/**
 * Normalizuje broj telefona sa izabranim pozivnim brojem države iz regiona.
 * Čisti razmake, crtice, zagrade, znak "+" i početnu nulu lokalnog broja (npr. "065 123-456" + "387" -> "38765123456").
 */
export function normalizeRegionalPhone(
  countryCode: RegionalCountryCode,
  rawInput: string,
): string | null {
  const trimmed = rawInput.trim()
  if (!trimmed) return null

  let digits = trimmed.replace(/\D/g, '')
  if (!digits) return null

  if (digits.startsWith('00')) {
    digits = digits.slice(2)
  }

  // Ako je korisnik zalijepio kompletan međunarodni broj sa pozivnim iz regiona
  const matchedPrefix = REGIONAL_CODE_LIST.find(
    (code) => digits.startsWith(code) && digits.length >= code.length + 7,
  )
  if (matchedPrefix) {
    const rest = digits.slice(matchedPrefix.length).replace(/^0+/, '')
    return rest.length >= 6 ? `${matchedPrefix}${rest}` : null
  }

  const localClean = digits.replace(/^0+/, '')
  if (localClean.length < 6) return null
  return `${countryCode}${localClean}`
}

/** Razdvaja sačuvani broj telefona na pozivni broj države i lokalni dio za uređivanje */
export function splitRegionalPhone(
  storedPhone: string | null | undefined,
  fallbackCode: RegionalCountryCode = '387',
): { countryCode: RegionalCountryCode; localNumber: string } {
  const digits = normalizePhoneDigits(storedPhone)
  if (!digits) return { countryCode: fallbackCode, localNumber: '' }

  const matched = REGIONAL_CODE_LIST.find(
    (code) => digits.startsWith(code) && digits.length >= code.length + 6,
  )
  if (matched) {
    return {
      countryCode: matched,
      localNumber: digits.slice(matched.length),
    }
  }
  return {
    countryCode: fallbackCode,
    localNumber: digits.replace(/^0+/, ''),
  }
}

/** Formatira čiste cifre za prikaz i kopiranje (npr. "+387 65 123 456") */
export function formatDisplayPhone(phone: string | null | undefined): string | null {
  const digits = normalizePhoneDigits(phone)
  if (!digits) return null
  const matched = REGIONAL_CODE_LIST.find((code) => digits.startsWith(code))
  if (matched) {
    const local = digits.slice(matched.length)
    return `+${matched} ${local.replace(/(\d{2,3})(\d{3})(\d+)/, '$1 $2 $3')}`
  }
  return `+${digits}`
}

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

export function buildDirectProfileInquiryMessage(): string {
  return 'Pozdrav! Vidio sam vaš profil na Svirka aplikaciji, zanima me da li ste slobodni za svirku...'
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
