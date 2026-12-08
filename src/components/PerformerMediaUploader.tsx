import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { motion } from 'motion/react'
import {
  CheckCircle2,
  ExternalLink,
  Film,
  ImagePlus,
  Link2,
  Loader2,
  Save,
  Trash2,
  Upload,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { parsePromoVideoUrl } from '../lib/videoUtils'
import { STORAGE_BUCKET } from '../types/database'

const MAX_VIDEO_BYTES = 50 * 1024 * 1024 // 50 MB
const MAX_IMAGE_BYTES = 10 * 1024 * 1024 // 10 MB
const MAX_GALLERY_ITEMS = 4
const SPRING_TRANSITION = { type: 'spring' as const, stiffness: 400, damping: 30 }

interface PerformerMediaUploaderProps {
  performerId: string
}

function sanitizeFileName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_')
}

function extractStoragePath(publicUrl: string): string | null {
  const marker = `/object/public/${STORAGE_BUCKET}/`
  const idx = publicUrl.indexOf(marker)
  if (idx === -1) return null
  return decodeURIComponent(publicUrl.slice(idx + marker.length).split('?')[0])
}

export default function PerformerMediaUploader({ performerId }: PerformerMediaUploaderProps) {
  const [coverVideoUrl, setCoverVideoUrl] = useState<string | null>(null)
  const [videoMode, setVideoMode] = useState<'upload' | 'link'>('upload')
  const [linkInput, setLinkInput] = useState('')
  const [galleryUrls, setGalleryUrls] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  const [uploadingVideo, setUploadingVideo] = useState(false)
  const [savingLink, setSavingLink] = useState(false)
  const [uploadingImages, setUploadingImages] = useState(false)
  const [removingItem, setRemovingItem] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const videoInputRef = useRef<HTMLInputElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancelled = false
    supabase
      .from('performer_details')
      .select('cover_video_url, gallery_urls')
      .eq('performer_id', performerId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) {
          setFeedback({ type: 'err', text: `Greška pri učitavanju medija: ${error.message}` })
        } else if (data) {
          const url = data.cover_video_url ?? null
          setCoverVideoUrl(url)
          const parsed = parsePromoVideoUrl(url)
          if (parsed && (parsed.kind === 'youtube' || parsed.kind === 'instagram')) {
            setVideoMode('link')
            setLinkInput(parsed.url)
          }
          setGalleryUrls(data.gallery_urls ?? [])
        }
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [performerId])

  async function uploadToBucket(file: File): Promise<string> {
    const safeName = sanitizeFileName(file.name)
    const path = `${performerId}/${Date.now()}_${safeName}`

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(path, file, {
        cacheControl: '3600',
        upsert: false,
      })

    if (uploadError) {
      throw new Error(uploadError.message)
    }

    const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path)
    return data.publicUrl
  }

  async function handleVideoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setFeedback(null)

    if (file.size > MAX_VIDEO_BYTES) {
      setFeedback({
        type: 'err',
        text: 'Video je prevelik (maks. 50 MB). Skratite snimak ili jednostavno nalijepite YouTube / Instagram link.',
      })
      return
    }

    setUploadingVideo(true)
    try {
      const previousUrl = coverVideoUrl
      const publicUrl = await uploadToBucket(file)

      const { error: dbError } = await supabase.from('performer_details').upsert(
        {
          performer_id: performerId,
          cover_video_url: publicUrl,
        },
        { onConflict: 'performer_id' },
      )

      if (dbError) throw new Error(dbError.message)

      setCoverVideoUrl(publicUrl)
      setLinkInput('')
      setFeedback({ type: 'ok', text: 'Promo video je uspješno sačuvan.' })

      if (previousUrl) {
        const oldPath = extractStoragePath(previousUrl)
        if (oldPath?.startsWith(`${performerId}/`)) {
          void supabase.storage.from(STORAGE_BUCKET).remove([oldPath])
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Nepoznata greška'
      setFeedback({ type: 'err', text: `Upload videa nije uspio: ${msg}` })
    } finally {
      setUploadingVideo(false)
    }
  }

  async function handleSaveVideoLink(e: FormEvent) {
    e.preventDefault()
    setFeedback(null)

    const parsed = parsePromoVideoUrl(linkInput)
    if (!parsed || (parsed.kind !== 'youtube' && parsed.kind !== 'instagram')) {
      setFeedback({
        type: 'err',
        text: 'Unesite ispravan YouTube (watch, youtu.be, shorts) ili Instagram (reel, p) link.',
      })
      return
    }

    setSavingLink(true)
    try {
      const previousUrl = coverVideoUrl
      const { error: dbError } = await supabase.from('performer_details').upsert(
        {
          performer_id: performerId,
          cover_video_url: parsed.url,
        },
        { onConflict: 'performer_id' },
      )

      if (dbError) throw new Error(dbError.message)

      setCoverVideoUrl(parsed.url)
      setLinkInput(parsed.url)
      setFeedback({
        type: 'ok',
        text:
          parsed.kind === 'youtube'
            ? 'YouTube promo video je uspješno sačuvan.'
            : 'Instagram promo link je uspješno sačuvan.',
      })

      if (previousUrl) {
        const oldPath = extractStoragePath(previousUrl)
        if (oldPath?.startsWith(`${performerId}/`)) {
          void supabase.storage.from(STORAGE_BUCKET).remove([oldPath])
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Nepoznata greška'
      setFeedback({ type: 'err', text: `Čuvanje linka nije uspjelo: ${msg}` })
    } finally {
      setSavingLink(false)
    }
  }

  async function handleRemoveVideo() {
    if (!coverVideoUrl || removingItem) return
    setFeedback(null)
    setRemovingItem('video')

    const oldUrl = coverVideoUrl
    const { error: dbError } = await supabase
      .from('performer_details')
      .update({ cover_video_url: null })
      .eq('performer_id', performerId)

    if (dbError) {
      setFeedback({ type: 'err', text: `Nije moguće ukloniti video: ${dbError.message}` })
      setRemovingItem(null)
      return
    }

    const oldPath = extractStoragePath(oldUrl)
    if (oldPath?.startsWith(`${performerId}/`)) {
      void supabase.storage.from(STORAGE_BUCKET).remove([oldPath])
    }

    setCoverVideoUrl(null)
    setLinkInput('')
    setFeedback({ type: 'ok', text: 'Promo video je uklonjen.' })
    setRemovingItem(null)
  }

  async function handleImagesChange(e: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files ?? [])
    e.target.value = ''
    if (selected.length === 0) return

    setFeedback(null)
    const remainingSlots = MAX_GALLERY_ITEMS - galleryUrls.length
    if (remainingSlots <= 0) {
      setFeedback({ type: 'err', text: `Galerija može imati najviše ${MAX_GALLERY_ITEMS} slike.` })
      return
    }

    const filesToUpload = selected.slice(0, remainingSlots)
    const oversized = filesToUpload.find((f) => f.size > MAX_IMAGE_BYTES)
    if (oversized) {
      setFeedback({
        type: 'err',
        text: `Slika "${oversized.name}" je prevelika (maksimalno 10 MB po slici).`,
      })
      return
    }

    setUploadingImages(true)
    try {
      const uploadedUrls: string[] = []
      for (const file of filesToUpload) {
        const url = await uploadToBucket(file)
        uploadedUrls.push(url)
      }

      const nextGallery = [...galleryUrls, ...uploadedUrls].slice(0, MAX_GALLERY_ITEMS)
      const { error: dbError } = await supabase.from('performer_details').upsert(
        {
          performer_id: performerId,
          gallery_urls: nextGallery,
        },
        { onConflict: 'performer_id' },
      )

      if (dbError) throw new Error(dbError.message)

      setGalleryUrls(nextGallery)
      setFeedback({
        type: 'ok',
        text:
          uploadedUrls.length === 1
            ? 'Slika je dodata u galeriju.'
            : `Dodato je ${uploadedUrls.length} slika u galeriju.`,
      })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Nepoznata greška'
      setFeedback({ type: 'err', text: `Upload slika nije uspio: ${msg}` })
    } finally {
      setUploadingImages(false)
    }
  }

  async function handleRemoveImage(urlToRemove: string) {
    if (removingItem) return
    setFeedback(null)
    setRemovingItem(urlToRemove)

    const nextGallery = galleryUrls.filter((u) => u !== urlToRemove)
    const { error: dbError } = await supabase
      .from('performer_details')
      .update({ gallery_urls: nextGallery })
      .eq('performer_id', performerId)

    if (dbError) {
      setFeedback({ type: 'err', text: `Nije moguće ukloniti sliku: ${dbError.message}` })
      setRemovingItem(null)
      return
    }

    const oldPath = extractStoragePath(urlToRemove)
    if (oldPath?.startsWith(`${performerId}/`)) {
      void supabase.storage.from(STORAGE_BUCKET).remove([oldPath])
    }

    setGalleryUrls(nextGallery)
    setFeedback({ type: 'ok', text: 'Slika je uklonjena iz galerije.' })
    setRemovingItem(null)
  }

  if (loading) {
    return (
      <div className="flex justify-center rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 py-12 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
        <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />
      </div>
    )
  }

  const parsedCover = parsePromoVideoUrl(coverVideoUrl)

  return (
    <div className="space-y-4">
      {feedback && (
        <p
          className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400'
              : 'border-rose-500/30 bg-rose-500/15 text-rose-400'
          }`}
        >
          {feedback.type === 'ok' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{feedback.text}</span>
        </p>
      )}

      {/* Glavni promo video */}
      <section className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <Film className="h-4 w-4 text-cyan-400" /> Glavni promo video
            </h2>
            <p className="text-xs text-white/55">
              Otpremi kratak snimak (do 50 MB) ili nalijepi YouTube / Instagram Reels link.
            </p>
          </div>
        </div>

        {/* Klizeći tabovi za izbor načina dodavanja videa */}
        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/[0.08] bg-[#070A10]/60 p-1">
          <button
            type="button"
            onClick={() => {
              setVideoMode('upload')
              setFeedback(null)
            }}
            className={`relative flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
              videoMode === 'upload' ? 'text-slate-950' : 'text-white/60 hover:text-white/90'
            }`}
          >
            {videoMode === 'upload' && (
              <motion.span
                layoutId="media-video-mode-pill"
                transition={SPRING_TRANSITION}
                className="absolute inset-0 rounded-lg bg-gradient-to-r from-cyan-400 to-blue-600 shadow-md shadow-cyan-500/20"
              />
            )}
            <Upload className="relative z-10 h-3.5 w-3.5" />
            <span className="relative z-10">Otpremi fajl</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setVideoMode('link')
              setFeedback(null)
            }}
            className={`relative flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
              videoMode === 'link' ? 'text-slate-950' : 'text-white/60 hover:text-white/90'
            }`}
          >
            {videoMode === 'link' && (
              <motion.span
                layoutId="media-video-mode-pill"
                transition={SPRING_TRANSITION}
                className="absolute inset-0 rounded-lg bg-gradient-to-r from-cyan-400 to-blue-600 shadow-md shadow-cyan-500/20"
              />
            )}
            <Link2 className="relative z-10 h-3.5 w-3.5" />
            <span className="relative z-10">YouTube / Instagram</span>
          </button>
        </div>

        {/* Trenutni promo video preview */}
        {coverVideoUrl && (
          <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#070A10]">
            {parsedCover?.kind === 'youtube' ? (
              <div className="aspect-video w-full bg-black">
                <iframe
                  src={parsedCover.embedUrl}
                  title="YouTube promo video"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full"
                />
              </div>
            ) : parsedCover?.kind === 'instagram' ? (
              <div className="flex flex-col items-center gap-2.5 bg-gradient-to-br from-cyan-700/35 via-blue-900/35 to-[#070A10] px-4 py-6 text-center">
                <span className="rounded-full border border-white/15 bg-black/40 px-2.5 py-0.5 text-[11px] font-medium text-white/80">
                  Instagram Reels / Video
                </span>
                <a
                  href={parsedCover.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 px-4 py-2 text-xs font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition active:scale-[0.98]"
                >
                  Pogledaj nastup na Instagramu
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            ) : (
              <video
                key={coverVideoUrl}
                src={coverVideoUrl}
                controls
                playsInline
                muted
                className="aspect-[4/5] max-h-72 w-full bg-black object-cover"
              />
            )}

            <div className="flex gap-2 p-2.5">
              {videoMode === 'upload' && (
                <button
                  type="button"
                  disabled={uploadingVideo || savingLink || removingItem !== null}
                  onClick={() => videoInputRef.current?.click()}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 py-2.5 text-xs font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition active:scale-[0.98] disabled:opacity-50"
                >
                  {uploadingVideo ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  Zamijeni fajl
                </button>
              )}
              <button
                type="button"
                disabled={uploadingVideo || savingLink || removingItem !== null}
                onClick={() => void handleRemoveVideo()}
                aria-label="Ukloni video"
                className={`flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/15 px-3.5 py-2.5 text-xs font-semibold text-rose-400 transition active:scale-[0.98] disabled:opacity-50 ${
                  videoMode === 'link' ? 'w-full' : ''
                }`}
              >
                {removingItem === 'video' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                Ukloni promo video
              </button>
            </div>
          </div>
        )}

        {/* Upload ili Link unos */}
        {videoMode === 'upload' ? (
          !coverVideoUrl && (
            <button
              type="button"
              disabled={uploadingVideo}
              onClick={() => videoInputRef.current?.click()}
              className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 bg-white/[0.03] px-4 py-8 text-center transition hover:border-cyan-500/50 disabled:opacity-50"
            >
              {uploadingVideo ? (
                <>
                  <Loader2 className="h-7 w-7 animate-spin text-cyan-400" />
                  <span className="text-sm font-medium">Otpremanje videa...</span>
                </>
              ) : (
                <>
                  <span className="flex h-11 w-11 items-center justify-center rounded-full border border-cyan-500/35 bg-cyan-500/15 text-cyan-400">
                    <Upload className="h-5 w-5" />
                  </span>
                  <span className="text-sm font-semibold">Dodaj promo video</span>
                  <span className="text-xs text-white/45">MP4, MOV ili WebM · maks. 50 MB</span>
                </>
              )}
            </button>
          )
        ) : (
          <form onSubmit={(e) => void handleSaveVideoLink(e)} className="space-y-2.5">
            <label className="block">
              <span className="mb-1 block text-xs text-white/60">
                Nalijepi YouTube / Instagram link
              </span>
              <input
                type="text"
                inputMode="url"
                required
                value={linkInput}
                onChange={(e) => {
                  setLinkInput(e.target.value)
                  setFeedback(null)
                }}
                placeholder="https://www.youtube.com/watch?v=... ili https://www.instagram.com/reel/..."
                className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2.5 text-sm outline-none transition placeholder:text-white/30 focus:border-cyan-500/50 focus:ring-2 focus:ring-cyan-500/20"
              />
            </label>
            <motion.button
              type="submit"
              whileTap={{ scale: 0.98 }}
              disabled={savingLink || uploadingVideo || removingItem !== null}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 py-2.5 text-xs font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:opacity-50"
            >
              {savingLink ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Sačuvaj promo link
            </motion.button>
          </form>
        )}

        <input
          ref={videoInputRef}
          type="file"
          accept="video/mp4,video/quicktime,video/webm,.mp4,.mov"
          onChange={(e) => void handleVideoChange(e)}
          className="hidden"
        />
      </section>

      {/* Galerija slika (do 4) */}
      <section className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <ImagePlus className="h-4 w-4 text-cyan-400" /> Galerija slika
            </h2>
            <p className="text-xs text-white/55">
              Dodaj do {MAX_GALLERY_ITEMS} fotografije sa nastupa (prva slika je naslovna ako nemaš video).
            </p>
          </div>
          <span className="rounded-full border border-cyan-500/35 bg-cyan-500/10 px-2.5 py-1 text-xs font-semibold text-cyan-300 tabular-nums">
            {galleryUrls.length}/{MAX_GALLERY_ITEMS}
          </span>
        </div>

        {galleryUrls.length > 0 && (
          <div className="grid grid-cols-2 gap-2.5">
            {galleryUrls.map((url, idx) => (
              <div
                key={url}
                className="group relative aspect-square overflow-hidden rounded-xl border border-white/[0.08] bg-[#070A10]"
              >
                <img
                  src={url}
                  alt={`Galerija ${idx + 1}`}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
                <button
                  type="button"
                  disabled={removingItem !== null}
                  onClick={() => void handleRemoveImage(url)}
                  aria-label={`Ukloni sliku ${idx + 1}`}
                  className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white backdrop-blur-sm transition hover:bg-rose-500 disabled:opacity-50"
                >
                  {removingItem === url ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                </button>
              </div>
            ))}
          </div>
        )}

        {galleryUrls.length < MAX_GALLERY_ITEMS && (
          <button
            type="button"
            disabled={uploadingImages}
            onClick={() => imageInputRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 bg-white/[0.03] py-3.5 text-sm font-semibold transition hover:border-cyan-500/50 disabled:opacity-50"
          >
            {uploadingImages ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
                Otpremanje slika...
              </>
            ) : (
              <>
                <ImagePlus className="h-4 w-4 text-cyan-400" />
                Dodaj slike (<span className="tabular-nums">{MAX_GALLERY_ITEMS - galleryUrls.length}</span> preostalo)
              </>
            )}
          </button>
        )}

        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => void handleImagesChange(e)}
          className="hidden"
        />
      </section>
    </div>
  )
}
