export type ParsedPromoVideo =
  | {
      kind: 'youtube'
      videoId: string
      url: string
      embedUrl: string
      thumbnailUrl: string
    }
  | {
      kind: 'instagram'
      url: string
    }
  | {
      kind: 'direct'
      url: string
    }
  | {
      kind: 'audio'
      url: string
    }

const DIRECT_VIDEO_RE = /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i
const DIRECT_AUDIO_RE = /\.(mp3|wav|m4a|aac|ogg|flac)(\?|#|$)/i
const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{6,15}$/

export function normalizeExternalUrl(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

export function extractYouTubeId(rawUrl: string): string | null {
  try {
    const parsed = new URL(normalizeExternalUrl(rawUrl))
    const host = parsed.hostname.replace(/^www\./, '').replace(/^m\./, '').toLowerCase()

    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0] ?? ''
      return YOUTUBE_ID_RE.test(id) ? id : null
    }

    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      const parts = parsed.pathname.split('/').filter(Boolean)
      if (parts[0] === 'watch') {
        const v = parsed.searchParams.get('v') ?? ''
        return YOUTUBE_ID_RE.test(v) ? v : null
      }
      if (parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live') {
        const id = parts[1] ?? ''
        return YOUTUBE_ID_RE.test(id) ? id : null
      }
    }
  } catch {
    return null
  }
  return null
}

export function isInstagramVideoUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(normalizeExternalUrl(rawUrl))
    const host = parsed.hostname.replace(/^www\./, '').replace(/^m\./, '').toLowerCase()
    if (host !== 'instagram.com') return false
    const parts = parsed.pathname.split('/').filter(Boolean)
    return (
      parts.length >= 2 &&
      (parts[0] === 'reel' || parts[0] === 'reels' || parts[0] === 'p' || parts[0] === 'tv')
    )
  } catch {
    return false
  }
}

export function isDirectVideoUrl(rawUrl: string | null | undefined): rawUrl is string {
  return !!rawUrl && DIRECT_VIDEO_RE.test(rawUrl)
}

export function isDirectAudioUrl(rawUrl: string | null | undefined): rawUrl is string {
  return !!rawUrl && DIRECT_AUDIO_RE.test(rawUrl)
}

export function parsePromoVideoUrl(rawUrl: string | null | undefined): ParsedPromoVideo | null {
  if (!rawUrl?.trim()) return null
  const trimmed = rawUrl.trim()

  const ytId = extractYouTubeId(trimmed)
  if (ytId) {
    return {
      kind: 'youtube',
      videoId: ytId,
      url: normalizeExternalUrl(trimmed),
      embedUrl: `https://www.youtube.com/embed/${ytId}?rel=0&playsinline=1`,
      thumbnailUrl: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`,
    }
  }

  if (isInstagramVideoUrl(trimmed)) {
    return {
      kind: 'instagram',
      url: normalizeExternalUrl(trimmed),
    }
  }

  if (isDirectVideoUrl(trimmed)) {
    return {
      kind: 'direct',
      url: trimmed,
    }
  }

  if (isDirectAudioUrl(trimmed)) {
    return {
      kind: 'audio',
      url: trimmed,
    }
  }

  return null
}
