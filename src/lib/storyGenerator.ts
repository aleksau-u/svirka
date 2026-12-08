import { addDays, toISODate } from './dates'

export interface AvailabilityStoryInput {
  fullName: string
  city: string
  genres: string[]
  blockedDates: string[]
  profileUrl?: string
}

export interface GeneratedStory {
  blob: Blob
  dataUrl: string
  dates: string[]
}

const CANVAS_WIDTH = 1080
const CANVAS_HEIGHT = 1920
const FONT_FAMILY = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'

const MONTH_SHORT = [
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

/** Pronalazi do `limit` prvih slobodnih petaka i subota u narednih `daysAhead` dana. */
export function getAvailableWeekendDates(
  blockedDates: Iterable<string>,
  daysAhead = 60,
  limit = 8,
): string[] {
  const blocked = new Set(blockedDates)
  const today = new Date()
  const available: string[] = []

  for (let i = 0; i <= daysAhead && available.length < limit; i++) {
    const d = addDays(today, i)
    const dayOfWeek = d.getDay() // 5 = petak, 6 = subota
    if (dayOfWeek !== 5 && dayOfWeek !== 6) continue

    const iso = toISODate(d)
    if (blocked.has(iso)) continue

    const dayLabel = dayOfWeek === 5 ? 'Pet' : 'Sub'
    available.push(`${dayLabel}, ${d.getDate()}. ${MONTH_SHORT[d.getMonth()]}`)
  }

  return available
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []

  const lines: string[] = []
  let current = words[0]

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate
    } else {
      lines.push(current)
      current = words[i]
      if (lines.length === maxLines - 1) {
        const rest = words.slice(i).join(' ')
        current = truncateText(ctx, rest, maxWidth)
        break
      }
    }
  }
  lines.push(truncateText(ctx, current, maxWidth))
  return lines.slice(0, maxLines)
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text
  let trimmed = text
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1)
  }
  return `${trimmed}…`
}

function formatShortLink(profileUrl?: string): string {
  if (!profileUrl) return 'svirka.app'
  const cleaned = profileUrl.replace(/^https?:\/\//i, '').replace(/\/$/, '')
  return cleaned.length > 44 ? `${cleaned.slice(0, 43)}…` : cleaned
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('Generisanje PNG slike nije uspjelo.'))
    }, 'image/png')
  })
}

/** Generiše 1080x1920 (9:16) Instagram Story PNG sliku u Electric Cyan & Cobalt stilu. */
export async function generateAvailabilityStory(
  input: AvailabilityStoryInput,
): Promise<GeneratedStory> {
  const canvas = document.createElement('canvas')
  canvas.width = CANVAS_WIDTH
  canvas.height = CANVAS_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Canvas 2D kontekst nije dostupan.')
  }

  const dates = getAvailableWeekendDates(input.blockedDates, 60, 8)

  // 1. Duboka ponoćno-crna pozadina (#070A10)
  ctx.fillStyle = '#070A10'
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

  // Suptilni hladni cyan snop na vrhu
  const topGlow = ctx.createRadialGradient(540, 120, 40, 540, 180, 760)
  topGlow.addColorStop(0, 'rgba(6, 182, 212, 0.3)')
  topGlow.addColorStop(0.5, 'rgba(37, 99, 235, 0.1)')
  topGlow.addColorStop(1, 'rgba(7, 10, 16, 0)')
  ctx.fillStyle = topGlow
  ctx.fillRect(0, 0, CANVAS_WIDTH, 960)

  // Suptilni kobalt snop na dnu
  const bottomGlow = ctx.createRadialGradient(540, 1840, 40, 540, 1780, 720)
  bottomGlow.addColorStop(0, 'rgba(37, 99, 235, 0.28)')
  bottomGlow.addColorStop(0.5, 'rgba(6, 182, 212, 0.08)')
  bottomGlow.addColorStop(1, 'rgba(7, 10, 16, 0)')
  ctx.fillStyle = bottomGlow
  ctx.fillRect(0, 960, CANVAS_WIDTH, 960)

  // Gornji brand bedž
  const badgeW = 360
  const badgeH = 56
  const badgeX = (CANVAS_WIDTH - badgeW) / 2
  const badgeY = 128
  drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 28)
  ctx.fillStyle = 'rgba(6, 182, 212, 0.15)'
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)'
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `700 22px ${FONT_FAMILY}`
  ctx.fillStyle = '#67E8F9'
  ctx.fillText('SVIRKA.APP  •  BOOKING', CANVAS_WIDTH / 2, badgeY + badgeH / 2 + 1)

  // 2. Ime izvođača, grad i žanrovi
  const nameSize = input.fullName.length > 22 ? 60 : 74
  ctx.font = `800 ${nameSize}px ${FONT_FAMILY}`
  ctx.fillStyle = '#FFFFFF'
  const nameLines = wrapText(ctx, input.fullName, 920, 2)
  const nameStartY = nameLines.length === 1 ? 286 : 258
  const nameLineHeight = nameSize + 14

  nameLines.forEach((line, idx) => {
    ctx.fillText(line, CANVAS_WIDTH / 2, nameStartY + idx * nameLineHeight)
  })

  const afterNameY = nameStartY + (nameLines.length - 1) * nameLineHeight + 68

  // Grad
  ctx.font = `600 34px ${FONT_FAMILY}`
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)'
  ctx.fillText(truncateText(ctx, input.city, 860), CANVAS_WIDTH / 2, afterNameY)

  // Žanrovi
  if (input.genres.length > 0) {
    const genreText = input.genres.slice(0, 4).join(' • ')
    ctx.font = `500 28px ${FONT_FAMILY}`
    ctx.fillStyle = '#22D3EE'
    ctx.fillText(truncateText(ctx, genreText, 900), CANVAS_WIDTH / 2, afterNameY + 52)
  }

  // 3. Centralna kartica "SLOBODNI TERMINI"
  const cardX = 80
  const cardY = 530
  const cardW = CANVAS_WIDTH - cardX * 2 // 920
  const cardH = 920
  const cardR = 44

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, cardR)
  ctx.fillStyle = 'rgba(15, 20, 31, 0.92)'
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)'
  ctx.stroke()

  // Suptilna tirkizna akcentna linija na vrhu kartice
  const accentGrad = ctx.createLinearGradient(cardX + 120, cardY, cardX + cardW - 120, cardY)
  accentGrad.addColorStop(0, 'rgba(34, 211, 238, 0)')
  accentGrad.addColorStop(0.5, 'rgba(34, 211, 238, 0.9)')
  accentGrad.addColorStop(1, 'rgba(34, 211, 238, 0)')
  ctx.fillStyle = accentGrad
  ctx.fillRect(cardX + 120, cardY, cardW - 240, 4)

  // Naslov kartice
  ctx.font = `800 38px ${FONT_FAMILY}`
  ctx.fillStyle = '#FFFFFF'
  ctx.fillText('SLOBODNI TERMINI', CANVAS_WIDTH / 2, cardY + 92)

  ctx.font = `500 25px ${FONT_FAMILY}`
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)'
  ctx.fillText('Slobodni vikendi u narednih 60 dana', CANVAS_WIDTH / 2, cardY + 144)

  // Linija razdvajanja
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)'
  ctx.fillRect(cardX + 56, cardY + 194, cardW - 112, 2)

  // Sadržaj kartice
  const bodyTop = cardY + 230
  const bodyHeight = cardH - 270

  if (dates.length > 0) {
    const cols = 2
    const rows = Math.ceil(dates.length / cols)
    const gapX = 28
    const gapY = 28
    const cellW = (cardW - 112 - gapX) / cols
    const cellH = 128
    const totalGridH = rows * cellH + (rows - 1) * gapY
    const startY = bodyTop + Math.max(0, (bodyHeight - totalGridH) / 2)

    dates.forEach((label, index) => {
      const row = Math.floor(index / cols)
      const col = index % cols
      const isLastOddItem = index === dates.length - 1 && dates.length % 2 === 1

      const x = isLastOddItem
        ? cardX + (cardW - cellW) / 2
        : cardX + 56 + col * (cellW + gapX)
      const y = startY + row * (cellH + gapY)

      drawRoundedRect(ctx, x, y, cellW, cellH, 26)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)'
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)'
      ctx.stroke()

      // Smaragdna tačka (slobodan termin)
      ctx.beginPath()
      ctx.arc(x + 42, y + cellH / 2, 9, 0, Math.PI * 2)
      ctx.fillStyle = '#34D399'
      ctx.fill()

      // Tekst datuma
      ctx.textAlign = 'left'
      ctx.font = `700 36px ${FONT_FAMILY}`
      ctx.fillStyle = '#FFFFFF'
      ctx.fillText(label, x + 70, y + cellH / 2 + 2)
      ctx.textAlign = 'center'
    })
  } else {
    const centerY = bodyTop + bodyHeight / 2
    ctx.font = `700 40px ${FONT_FAMILY}`
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)'
    const emptyLines = wrapText(
      ctx,
      'Otvoreni upiti za radne dane i nove termine',
      cardW - 140,
      3,
    )
    const lineH = 56
    const startY = centerY - ((emptyLines.length - 1) * lineH) / 2 - 20
    emptyLines.forEach((line, idx) => {
      ctx.fillText(line, CANVAS_WIDTH / 2, startY + idx * lineH)
    })

    ctx.font = `500 26px ${FONT_FAMILY}`
    ctx.fillStyle = '#22D3EE'
    ctx.fillText('Pošalji upit direktno preko profila', CANVAS_WIDTH / 2, startY + emptyLines.length * lineH + 28)
  }

  // 4. Donji poziv na akciju + kratki link profila
  const ctaW = 760
  const ctaH = 98
  const ctaX = (CANVAS_WIDTH - ctaW) / 2
  const ctaY = 1565

  const ctaGrad = ctx.createLinearGradient(ctaX, ctaY, ctaX + ctaW, ctaY + ctaH)
  ctaGrad.addColorStop(0, '#22D3EE')
  ctaGrad.addColorStop(1, '#2563EB')

  drawRoundedRect(ctx, ctaX, ctaY, ctaW, ctaH, 30)
  ctx.fillStyle = ctaGrad
  ctx.fill()

  ctx.font = `800 36px ${FONT_FAMILY}`
  ctx.fillStyle = '#020617'
  ctx.fillText('Bukiraj direktno na Svirka.app', CANVAS_WIDTH / 2, ctaY + ctaH / 2 + 1)

  // Kratki link profila
  const shortLink = formatShortLink(input.profileUrl)
  ctx.font = `500 28px ${FONT_FAMILY}`
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)'
  ctx.fillText(shortLink, CANVAS_WIDTH / 2, ctaY + ctaH + 64)

  const blob = await canvasToBlob(canvas)
  const dataUrl = canvas.toDataURL('image/png')

  return { blob, dataUrl, dates }
}
