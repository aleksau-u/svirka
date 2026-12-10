import { useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import {
  ExternalLink,
  Link2,
  Loader2,
  Mic2,
  Plus,
  Speaker,
  X,
} from 'lucide-react'
import AnimatedCheckmark from './AnimatedCheckmark'
import RegionalPhoneInput from './RegionalPhoneInput'
import { ALL_CITIES } from '../data/locations'
import { LINEUP_LABELS } from '../lib/performers'
import { normalizeRegionalPhone, type RegionalCountryCode } from '../lib/messaging'
import { parsePromoVideoUrl } from '../lib/videoUtils'
import { supabase } from '../lib/supabase'
import { navigate, performerPath } from '../lib/router'
import type { LineupType } from '../types/database'

interface CreateCatalogPerformerModalProps {
  curatorUserId: string
  onCreated: () => void
  onClose: () => void
}

const LINEUP_TYPES: LineupType[] = ['band', 'duo', 'solo', 'dj']
const GENRE_OPTIONS = [
  'Pop/Rock',
  'Narodna/Kafana',
  'Akustika',
  'DJ / House',
  'Ex-Yu',
  'Zabavna',
  'Jazz / Funk',
]

const INPUT_CLASS =
  'w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20'

export default function CreateCatalogPerformerModal({
  curatorUserId,
  onCreated,
  onClose,
}: CreateCatalogPerformerModalProps) {
  const [isUnclaimed, setIsUnclaimed] = useState(true)
  const [fullName, setFullName] = useState('')
  const [city, setCity] = useState('')
  const [lineupType, setLineupType] = useState<LineupType>('band')
  const [phoneCountry, setPhoneCountry] = useState<RegionalCountryCode>('387')
  const [phoneLocal, setPhoneLocal] = useState('')
  const [genres, setGenres] = useState<string[]>([])
  const [startingPrice, setStartingPrice] = useState('')
  const [instagram, setInstagram] = useState('')
  const [hasOwnSound, setHasOwnSound] = useState(true)
  const [bio, setBio] = useState('')
  const [mediaUrl, setMediaUrl] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [createdPerformer, setCreatedPerformer] = useState<{ id: string; name: string } | null>(
    null,
  )

  function toggleGenre(g: string) {
    setGenres((prev) => (prev.includes(g) ? prev.filter((item) => item !== g) : [...prev, g]))
  }

  function resetForAnother() {
    setFullName('')
    setCity('')
    setPhoneLocal('')
    setGenres([])
    setStartingPrice('')
    setInstagram('')
    setBio('')
    setMediaUrl('')
    setError(null)
    setCreatedPerformer(null)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    const trimmedName = fullName.trim()
    const trimmedCity = city.trim()
    if (!trimmedName || !trimmedCity) {
      setError('Ime izvođača / benda i grad su obavezni.')
      return
    }

    const normalizedPhone = normalizeRegionalPhone(phoneCountry, phoneLocal)
    if (phoneLocal.trim() && !normalizedPhone) {
      setError('Unesi ispravan lokalni broj (najmanje 6 cifara) ili ostavi prazno.')
      return
    }

    const parsedPrice =
      startingPrice.trim() === '' ? null : Math.max(0, Math.round(Number(startingPrice)))
    if (parsedPrice !== null && Number.isNaN(parsedPrice)) {
      setError('Početna cijena mora biti broj.')
      return
    }

    setSubmitting(true)

    const { data: insertedProfile, error: profileError } = await supabase
      .from('profiles')
      .insert({
        role: 'performer',
        full_name: trimmedName,
        city: trimmedCity,
        phone_whatsapp: normalizedPhone,
        is_claimed: !isUnclaimed,
        created_by: curatorUserId,
        last_active_at: new Date().toISOString(),
      })
      .select('id')
      .single()

    if (profileError || !insertedProfile) {
      setError(
        `Greška pri kreiranju profila: ${profileError?.message ?? 'Nepoznata greška.'}`,
      )
      setSubmitting(false)
      return
    }

    const trimmedMedia = mediaUrl.trim()
    const isPromoVideo = Boolean(trimmedMedia && parsePromoVideoUrl(trimmedMedia))
    const cleanInstagram = instagram.trim().replace(/^@+/, '') || null

    const { error: detailsError } = await supabase.from('performer_details').upsert(
      {
        performer_id: insertedProfile.id,
        bio: bio.trim() || null,
        genres,
        lineup_type: lineupType,
        has_own_sound: hasOwnSound,
        starting_price: parsedPrice,
        instagram_handle: cleanInstagram,
        cover_video_url: isPromoVideo ? trimmedMedia : null,
        gallery_urls: trimmedMedia && !isPromoVideo ? [trimmedMedia] : [],
      },
      { onConflict: 'performer_id' },
    )

    if (detailsError) {
      setError(`Profil je kreiran, ali detalji nisu sačuvani: ${detailsError.message}`)
      setSubmitting(false)
      return
    }

    setSubmitting(false)
    setCreatedPerformer({ id: insertedProfile.id, name: trimmedName })
    onCreated()
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-catalog-title"
        initial={{ opacity: 0, y: 36, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 360, damping: 30 }}
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-3xl border border-white/[0.08] bg-[#0F141F]/95 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_24px_70px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:rounded-3xl"
      >
        {/* Zaglavlje */}
        <div className="shrink-0 border-b border-white/[0.08] px-5 pb-3.5 pt-4">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/15 sm:hidden" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-lg shadow-amber-500/20">
                <Mic2 className="h-5 w-5" />
              </span>
              <div>
                <h2 id="create-catalog-title" className="text-base font-bold text-white">
                  Dodaj novog izvođača u katalog
                </h2>
                <p className="text-[11px] text-white/55">
                  Unesi bend, pjevača ili DJ-a iz bilo kojeg grada u regionu
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Zatvori"
              className="rounded-full border border-white/[0.08] bg-white/[0.04] p-1.5 text-white/65 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Sadržaj */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {createdPerformer ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="py-4 text-center"
            >
              <AnimatedCheckmark size={64} tone="emerald" className="mb-4" />
              <h3 className="text-lg font-bold text-white">
                {createdPerformer.name} je dodat u katalog!
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-white/65">
                Profil je odmah vidljiv na Istraži ekranu i na mapi regiona. Naknadno možeš dodati
                galeriju fotografija, pakete i zauzete termine u sekciji Katalog izvođača.
              </p>

              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={resetForAnother}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110"
                >
                  <Plus className="h-4 w-4" />
                  Dodaj još jednog izvođača
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const targetId = createdPerformer.id
                    onClose()
                    navigate(performerPath(targetId))
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 py-2.5 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Otvori javni profil
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] py-2.5 text-xs font-medium text-white/75 transition hover:bg-white/10"
                >
                  Zatvori
                </button>
              </div>
            </motion.div>
          ) : (
            <form id="catalog-performer-form" onSubmit={handleSubmit} className="space-y-4">
              {/* Prekidač: Nepreuzet profil (za katalog) */}
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-amber-200">
                    Kreiraj kao nepreuzet profil (za katalog)
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-white/60">
                    {isUnclaimed
                      ? 'Profil će imati baner „Preuzmi profil“ da bend kasnije preuzme uređivanje.'
                      : 'Kreiraj kao tvoj sopstveni dodatni projekat / bend kojim direktno upravljaš.'}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isUnclaimed}
                  aria-label="Kreiraj kao nepreuzet profil za katalog"
                  onClick={() => setIsUnclaimed((v) => !v)}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                    isUnclaimed ? 'bg-amber-500' : 'bg-white/15'
                  }`}
                >
                  <span
                    className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-slate-950 transition-transform ${
                      isUnclaimed ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs text-white/60">Ime / Naziv benda *</span>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="npr. Tropico Acoustic"
                    className={INPUT_CLASS}
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs text-white/60">Grad *</span>
                  <input
                    type="text"
                    required
                    list="catalog-regional-cities"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="npr. Banja Luka, Podgorica..."
                    className={INPUT_CLASS}
                  />
                  <datalist id="catalog-regional-cities">
                    {ALL_CITIES.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </label>
              </div>

              {/* Postava */}
              <div>
                <span className="mb-1.5 block text-xs text-white/60">Postava</span>
                <div className="grid grid-cols-4 gap-2">
                  {LINEUP_TYPES.map((type) => {
                    const active = lineupType === type
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setLineupType(type)}
                        className={`rounded-xl border py-2 text-xs font-semibold transition active:scale-95 ${
                          active
                            ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                            : 'border-white/[0.08] bg-white/[0.04] text-white/65 hover:border-white/15'
                        }`}
                      >
                        {LINEUP_LABELS[type]}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Regionalni broj telefona */}
              <RegionalPhoneInput
                id="catalog-performer-phone"
                countryCode={phoneCountry}
                localNumber={phoneLocal}
                onCountryCodeChange={setPhoneCountry}
                onLocalNumberChange={setPhoneLocal}
                accent="amber"
              />

              {/* Žanrovi */}
              <div>
                <span className="mb-1.5 block text-xs text-white/60">Žanrovi</span>
                <div className="flex flex-wrap gap-1.5">
                  {GENRE_OPTIONS.map((genre) => {
                    const active = genres.includes(genre)
                    return (
                      <button
                        key={genre}
                        type="button"
                        onClick={() => toggleGenre(genre)}
                        className={`rounded-full border px-3 py-1 text-xs transition active:scale-95 ${
                          active
                            ? 'border-amber-400/60 bg-gradient-to-r from-amber-400 to-orange-500 font-semibold text-slate-950 shadow-md shadow-amber-500/20'
                            : 'border-white/[0.08] bg-white/[0.04] font-medium text-white/75 hover:border-white/15'
                        }`}
                      >
                        {genre}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Početna cijena + Instagram */}
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-xs text-white/60">Početna cijena (€)</span>
                  <input
                    type="number"
                    min={0}
                    step={10}
                    inputMode="numeric"
                    value={startingPrice}
                    onChange={(e) => setStartingPrice(e.target.value)}
                    placeholder="npr. 300"
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs text-white/60">Instagram</span>
                  <div className="flex items-center rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 transition focus-within:border-amber-500/50 focus-within:ring-2 focus-within:ring-amber-500/20">
                    <span className="text-sm text-white/40">@</span>
                    <input
                      type="text"
                      value={instagram}
                      onChange={(e) => setInstagram(e.target.value)}
                      placeholder="naziv_benda"
                      className="w-full min-w-0 bg-transparent py-2.5 pl-1 text-sm text-white outline-none placeholder:text-white/30"
                    />
                  </div>
                </label>
              </div>

              {/* Sopstveno ozvučenje */}
              <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-2.5">
                <div className="flex items-center gap-2">
                  <Speaker
                    className={`h-4 w-4 ${hasOwnSound ? 'text-emerald-400' : 'text-white/40'}`}
                  />
                  <span className="text-xs font-medium text-white">Ima sopstveno ozvučenje</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={hasOwnSound}
                  aria-label="Sopstveno ozvučenje"
                  onClick={() => setHasOwnSound((v) => !v)}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                    hasOwnSound ? 'bg-emerald-500' : 'bg-white/15'
                  }`}
                >
                  <span
                    className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                      hasOwnSound ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Cover video ili slika URL */}
              <label className="block">
                <span className="mb-1 flex items-center gap-1.5 text-xs text-white/60">
                  <Link2 className="h-3.5 w-3.5 text-amber-400" />
                  Link ka YouTube/Instagram videu ili slici (opcionalno)
                </span>
                <input
                  type="url"
                  value={mediaUrl}
                  onChange={(e) => setMediaUrl(e.target.value)}
                  placeholder="https://youtube.com/... ili https://.../slika.jpg"
                  className={INPUT_CLASS}
                />
              </label>

              {/* Kratak opis */}
              <label className="block">
                <span className="mb-1 block text-xs text-white/60">Kratak opis (bio)</span>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Stil svirke, sastav benda, iskustvo na svadbama ili klupskim svirkama..."
                  className={`${INPUT_CLASS} resize-none`}
                />
              </label>

              {error && (
                <p className="rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-400">
                  {error}
                </p>
              )}
            </form>
          )}
        </div>

        {/* Fiksno donje dugme za čuvanje */}
        {!createdPerformer && (
          <div className="shrink-0 border-t border-white/[0.08] px-5 py-3.5">
            <motion.button
              type="submit"
              form="catalog-performer-form"
              whileTap={{ scale: 0.985 }}
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110 disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Sačuvaj profil u katalog
            </motion.button>
          </div>
        )}
      </motion.div>
    </motion.div>
  )
}
