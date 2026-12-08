import { useState } from 'react'
import { ExternalLink, Music2, Play } from 'lucide-react'
import { parsePromoVideoUrl } from '../lib/videoUtils'
import type { PerformerView } from '../lib/performers'

const GRADIENTS = [
  'from-cyan-700/65 via-slate-900 to-[#070A10]',
  'from-blue-700/65 via-slate-900 to-[#070A10]',
  'from-sky-700/60 via-slate-900 to-[#070A10]',
  'from-teal-800/60 via-slate-900 to-[#070A10]',
]

function gradientFor(id: string) {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return GRADIENTS[h % GRADIENTS.length]
}

interface CoverMediaProps {
  performer: PerformerView
  /** card: video preview + play ikonica; hero: video/embed sa kontrolama */
  variant: 'card' | 'hero'
}

export default function CoverMedia({ performer, variant }: CoverMediaProps) {
  const [imgFailed, setImgFailed] = useState(false)
  const [videoFailed, setVideoFailed] = useState(false)

  const parsed = parsePromoVideoUrl(performer.coverVideoUrl)

  // 1. YouTube promo video
  if (parsed?.kind === 'youtube') {
    if (variant === 'hero') {
      return (
        <div className="absolute inset-0 overflow-hidden bg-[#070A10]">
          <img
            src={parsed.thumbnailUrl}
            alt=""
            aria-hidden="true"
            className="h-full w-full scale-110 object-cover opacity-35 blur-xl"
          />
          <div className="absolute inset-0 flex items-center justify-center px-3 pb-24 pt-16">
            <div className="aspect-video w-full overflow-hidden rounded-2xl border border-white/[0.12] bg-black shadow-2xl">
              <iframe
                src={parsed.embedUrl}
                title={`${performer.fullName} — YouTube promo video`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          </div>
        </div>
      )
    }

    // Card: YouTube thumbnail + Play ikonica
    return (
      <div className={`absolute inset-0 overflow-hidden bg-gradient-to-br ${gradientFor(performer.id)}`}>
        {!imgFailed ? (
          <img
            src={parsed.thumbnailUrl}
            alt={performer.fullName}
            loading="lazy"
            className="h-full w-full object-cover"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Music2 className="h-16 w-16 text-cyan-400/25" />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/25 bg-[#FF0000]/85 shadow-lg backdrop-blur-md">
            <Play className="ml-0.5 h-6 w-6 fill-white text-white" />
          </div>
        </div>
      </div>
    )
  }

  // 2. Instagram Reels / Post promo video
  if (parsed?.kind === 'instagram') {
    const showBackdropImage = !!performer.coverImageUrl && !imgFailed

    return (
      <div className="absolute inset-0 overflow-hidden bg-gradient-to-br from-cyan-700/50 via-blue-900/50 to-[#070A10]">
        {showBackdropImage && (
          <img
            src={performer.coverImageUrl ?? undefined}
            alt={performer.fullName}
            loading="lazy"
            className="h-full w-full object-cover opacity-55"
            onError={() => setImgFailed(true)}
          />
        )}

        {variant === 'hero' ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center px-6 pb-20 pt-14 text-center">
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/[0.12] bg-[#070A10]/70 px-5 py-4 shadow-xl backdrop-blur-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white/85">
                Instagram Reels
              </span>
              <a
                href={parsed.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition active:scale-[0.98]"
              >
                Pogledaj nastup na Instagramu
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>
        ) : (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-cyan-300/35 bg-gradient-to-tr from-cyan-400 to-blue-600 shadow-lg shadow-cyan-500/25">
              <Play className="ml-0.5 h-6 w-6 fill-slate-950 text-slate-950" />
            </div>
            <span className="rounded-full border border-white/15 bg-[#070A10]/65 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
              Pogledaj nastup na Instagramu
            </span>
          </div>
        )}
      </div>
    )
  }

  // 3. Direktan video fajl (.mp4 / .mov / .webm) ili slika / fallback gradijent
  const showVideo = parsed?.kind === 'direct' && !videoFailed
  const showImage = !showVideo && !!performer.coverImageUrl && !imgFailed

  return (
    <div className={`absolute inset-0 overflow-hidden bg-gradient-to-br ${gradientFor(performer.id)}`}>
      {showVideo && (
        <video
          src={`${parsed.url}#t=0.1`}
          className="h-full w-full object-cover"
          muted
          playsInline
          preload="metadata"
          loop
          controls={variant === 'hero'}
          onError={() => setVideoFailed(true)}
        />
      )}
      {showImage && (
        <img
          src={performer.coverImageUrl ?? undefined}
          alt={performer.fullName}
          loading="lazy"
          className="h-full w-full object-cover"
          onError={() => setImgFailed(true)}
        />
      )}
      {!showVideo && !showImage && (
        <div className="flex h-full w-full items-center justify-center">
          <Music2 className="h-16 w-16 text-cyan-400/25" />
        </div>
      )}

      {variant === 'card' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-cyan-400/35 bg-[#070A10]/55 shadow-lg backdrop-blur-md">
            <Play className="ml-0.5 h-6 w-6 fill-cyan-400 text-cyan-400" />
          </div>
        </div>
      )}
      {variant === 'hero' && !showVideo && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-cyan-400/35 bg-[#070A10]/55 shadow-lg backdrop-blur-md">
            <Play className="ml-0.5 h-6 w-6 fill-cyan-400 text-cyan-400" />
          </div>
        </div>
      )}
    </div>
  )
}
