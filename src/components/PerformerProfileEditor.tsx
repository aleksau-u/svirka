import { useEffect, useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import {
  Calendar,
  Car,
  CheckCircle2,
  Loader2,
  MapPin,
  Maximize2,
  Package,
  Plus,
  Save,
  Sliders,
  Speaker,
  Trash2,
  Umbrella,
  Volume2,
  Zap,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import RegionalPhoneInput from './RegionalPhoneInput'
import { formatDateShortWithWeekday, todayISO } from '../lib/dates'
import {
  normalizeRegionalPhone,
  splitRegionalPhone,
  type RegionalCountryCode,
} from '../lib/messaging'
import { supabase } from '../lib/supabase'
import {
  LINEUP_LABELS,
  TECHNICAL_RIDER_OPTIONS,
  TRAVEL_RADIUS_LABELS,
} from '../lib/performers'
import { ALL_CITIES } from '../data/locations'
import type {
  LineupType,
  PerformancePackage,
  Profile,
  PublicGig,
  TechnicalRiderKey,
  TravelRadius,
} from '../types/database'

const RIDER_ICONS: Record<TechnicalRiderKey, typeof Zap> = {
  power_220v: Zap,
  stage_space: Maximize2,
  parking: Car,
  sound_engineer: Sliders,
  covered_stage: Umbrella,
  mixer_available: Volume2,
}

const GENRE_OPTIONS = [
  'Pop/Rock',
  'Narodna/Kafana',
  'Akustika',
  'DJ / House',
  'Ex-Yu',
  'Zabavna',
  'Jazz / Funk',
]

const LINEUP_TYPES: LineupType[] = ['solo', 'duo', 'band', 'dj']
const TRAVEL_OPTIONS: TravelRadius[] = ['local', 'fuel_agreement', 'region']
const PACKAGE_DURATIONS = ['2-3 sata', '4-5 sati', 'Cijelo veče'] as const
const PACKAGE_PRESETS = [
  { name: 'Klupska svirka', duration: '2-3 sata', description: 'Standardni klupski set uz dogovor repertoara.' },
  { name: 'Privatna proslava', duration: '4-5 sati', description: 'Rođendani, proslave i korporativni događaji.' },
  { name: 'Svadba — Cijelo veče', duration: 'Cijelo veče', description: 'Kompletan svadbeni program do kraja proslave.' },
] as const
const MAX_PACKAGES = 4

const INPUT_CLASS =
  'w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2.5 text-sm outline-none transition placeholder:text-white/30 focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20'

interface PerformerProfileEditorProps {
  profile: Profile
  isCuratedProfile?: boolean
  onSaved?: () => void
}

export default function PerformerProfileEditor({
  profile,
  isCuratedProfile = false,
  onSaved,
}: PerformerProfileEditorProps) {
  const { refreshProfile } = useAuth()

  const initialPhone = splitRegionalPhone(profile.phone_whatsapp)
  const [fullName, setFullName] = useState(profile.full_name)
  const [city, setCity] = useState(profile.city)
  const [phoneCountry, setPhoneCountry] = useState<RegionalCountryCode>(initialPhone.countryCode)
  const [phoneLocal, setPhoneLocal] = useState(initialPhone.localNumber)

  const [bio, setBio] = useState('')
  const [repertoire, setRepertoire] = useState('')
  const [genres, setGenres] = useState<string[]>([])
  const [lineupType, setLineupType] = useState<LineupType | null>(null)
  const [travelRadius, setTravelRadius] = useState<TravelRadius | null>(null)
  const [hasOwnSound, setHasOwnSound] = useState(false)
  const [startingPrice, setStartingPrice] = useState('')
  const [instagram, setInstagram] = useState('')
  const [technicalRider, setTechnicalRider] = useState<string[]>([])
  const [publicGigs, setPublicGigs] = useState<PublicGig[]>([])
  const [newGigDate, setNewGigDate] = useState(todayISO)
  const [newGigVenue, setNewGigVenue] = useState('')
  const [newGigCity, setNewGigCity] = useState(profile.city)

  const [packages, setPackages] = useState<PerformancePackage[]>([])
  const [newPkgName, setNewPkgName] = useState('')
  const [newPkgDuration, setNewPkgDuration] = useState<string>(PACKAGE_DURATIONS[0])
  const [newPkgPrice, setNewPkgPrice] = useState('')
  const [newPkgDesc, setNewPkgDesc] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedMessage, setSavedMessage] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    supabase
      .from('performer_details')
      .select('*')
      .eq('performer_id', profile.id)
      .maybeSingle()
      .then(({ data, error: fetchError }) => {
        if (cancelled) return
        if (fetchError) {
          setError(`Greška pri učitavanju detalja: ${fetchError.message}`)
        } else if (data) {
          setBio(data.bio ?? '')
          setRepertoire(data.repertoire ?? '')
          setGenres(data.genres ?? [])
          setLineupType(data.lineup_type ?? null)
          setTravelRadius(data.travel_radius ?? null)
          setHasOwnSound(Boolean(data.has_own_sound))
          setStartingPrice(data.starting_price != null ? String(data.starting_price) : '')
          setInstagram(data.instagram_handle ?? '')
          setTechnicalRider(data.technical_rider ?? [])
          setPublicGigs(Array.isArray(data.public_gigs) ? data.public_gigs : [])
          setPackages(Array.isArray(data.packages) ? data.packages : [])
        }
        setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [profile.id])

  function toggleGenre(genre: string) {
    setSavedMessage(null)
    setGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre],
    )
  }

  function toggleTechnicalRider(key: TechnicalRiderKey) {
    setSavedMessage(null)
    setTechnicalRider((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    )
  }

  function handleAddPublicGig() {
    const trimmedVenue = newGigVenue.trim()
    const trimmedCity = newGigCity.trim()
    if (!newGigDate || !trimmedVenue || !trimmedCity) {
      setError('Za javni nastup unesi datum, naziv lokala i grad.')
      return
    }
    setError(null)
    setSavedMessage(null)
    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `gig-${Date.now()}`
    setPublicGigs((prev) =>
      [
        ...prev,
        { id, date: newGigDate, venue_name: trimmedVenue, city: trimmedCity },
      ].sort((a, b) => a.date.localeCompare(b.date)),
    )
    setNewGigVenue('')
  }

  function handleRemovePublicGig(id: string) {
    setSavedMessage(null)
    setPublicGigs((prev) => prev.filter((g) => g.id !== id))
  }

  function handleAddPackage() {
    if (packages.length >= MAX_PACKAGES) {
      setError(`Možeš dodati najviše ${MAX_PACKAGES} paketa nastupa.`)
      return
    }
    const trimmedName = newPkgName.trim()
    const parsedPrice = Math.round(Number(newPkgPrice))
    if (!trimmedName || !newPkgPrice.trim() || Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      setError('Za paket nastupa unesi naziv i ispravnu cijenu u eurima.')
      return
    }
    setError(null)
    setSavedMessage(null)
    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `pkg-${Date.now()}`
    setPackages((prev) => [
      ...prev,
      {
        id,
        name: trimmedName,
        duration: newPkgDuration,
        price: parsedPrice,
        description: newPkgDesc.trim() || null,
      },
    ])
    setNewPkgName('')
    setNewPkgPrice('')
    setNewPkgDesc('')
  }

  function handleRemovePackage(id: string) {
    setSavedMessage(null)
    setPackages((prev) => prev.filter((pkg) => pkg.id !== id))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSavedMessage(null)

    const trimmedName = fullName.trim()
    const trimmedCity = city.trim()
    if (!trimmedName || !trimmedCity) {
      setError('Ime/naziv i grad su obavezni.')
      return
    }

    const parsedPrice =
      startingPrice.trim() === '' ? null : Math.max(0, Math.round(Number(startingPrice)))
    if (parsedPrice !== null && Number.isNaN(parsedPrice)) {
      setError('Početna cijena mora biti ispravan broj.')
      return
    }

    setSaving(true)

    const normalizedPhone = normalizeRegionalPhone(phoneCountry, phoneLocal)
    if (phoneLocal.trim() && !normalizedPhone) {
      setError('Unesi ispravan broj telefona (najmanje 6 cifara bez pozivnog broja).')
      setSaving(false)
      return
    }

    const { error: profileError } = await supabase
      .from('profiles')
      .update({
        full_name: trimmedName,
        city: trimmedCity,
        phone_whatsapp: normalizedPhone,
        last_active_at: new Date().toISOString(),
      })
      .eq('id', profile.id)

    if (profileError) {
      setError(`Greška pri čuvanju osnovnih podataka: ${profileError.message}`)
      setSaving(false)
      return
    }

    const cleanInstagram = instagram.trim().replace(/^@+/, '') || null

    const lowestPackagePrice =
      packages.length > 0 ? Math.min(...packages.map((p) => p.price)) : null
    const effectiveStartingPrice = parsedPrice ?? lowestPackagePrice

    const { error: detailsError } = await supabase.from('performer_details').upsert(
      {
        performer_id: profile.id,
        bio: bio.trim() || null,
        repertoire: repertoire.trim() || null,
        genres,
        lineup_type: lineupType,
        travel_radius: travelRadius,
        has_own_sound: hasOwnSound,
        starting_price: effectiveStartingPrice,
        instagram_handle: cleanInstagram,
        technical_rider: technicalRider,
        public_gigs: publicGigs,
        packages,
      },
      { onConflict: 'performer_id' },
    )

    if (detailsError) {
      setError(`Greška pri čuvanju izvođačkih detalja: ${detailsError.message}`)
      setSaving(false)
      return
    }

    if (isCuratedProfile) {
      onSaved?.()
    } else {
      await refreshProfile()
      onSaved?.()
    }
    setInstagram(cleanInstagram ?? '')
    setSavedMessage('Profil je uspješno sačuvan i vidljiv na Istraži ekranu.')
    setSaving(false)
  }

  if (loading) {
    return (
      <div className="flex justify-center rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 py-12 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
        <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
      </div>
    )
  }

  const allGenres = Array.from(new Set([...GENRE_OPTIONS, ...genres]))

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#0F141F]/90 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl"
    >
      <div>
        <h2 className="text-base font-semibold">Podaci o izvođaču</h2>
        <p className="text-xs text-white/55">
          Ovi podaci se prikazuju lokalima na Istraži ekranu i tvom EPK profilu.
        </p>
      </div>

      <label className="block">
        <span className="mb-1 block text-xs text-white/60">Ime / Naziv benda *</span>
        <input
          type="text"
          required
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value)
            setSavedMessage(null)
          }}
          placeholder="npr. Band Nova"
          className={INPUT_CLASS}
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-xs text-white/60">Grad *</span>
        <input
          type="text"
          required
          list="svirka-cities"
          value={city}
          onChange={(e) => {
            setCity(e.target.value)
            setSavedMessage(null)
          }}
          placeholder="npr. Podgorica"
          className={INPUT_CLASS}
        />
        <datalist id="svirka-cities">
          {ALL_CITIES.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </label>

      <RegionalPhoneInput
        id={`performer-phone-${profile.id}`}
        countryCode={phoneCountry}
        localNumber={phoneLocal}
        onCountryCodeChange={(code) => {
          setPhoneCountry(code)
          setSavedMessage(null)
        }}
        onLocalNumberChange={(val) => {
          setPhoneLocal(val)
          setSavedMessage(null)
        }}
        accent="amber"
      />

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
                onClick={() => {
                  setLineupType(type)
                  setSavedMessage(null)
                }}
                className={`rounded-xl border py-2.5 text-xs font-semibold transition active:scale-95 ${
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

      {/* Žanrovi */}
      <div>
        <span className="mb-1.5 block text-xs text-white/60">Žanrovi (izaberi jedan ili više)</span>
        <div className="flex flex-wrap gap-2">
          {allGenres.map((genre) => {
            const active = genres.includes(genre)
            return (
              <button
                key={genre}
                type="button"
                onClick={() => toggleGenre(genre)}
                className={`rounded-full border px-3 py-1.5 text-xs transition active:scale-95 ${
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

      {/* Spremnost za putovanje */}
      <div>
        <span className="mb-1.5 flex items-center gap-1.5 text-xs text-white/60">
          <Car className="h-3.5 w-3.5 text-amber-400" /> Spremnost za putovanje
        </span>
        <div className="space-y-1.5">
          {TRAVEL_OPTIONS.map((option) => {
            const active = travelRadius === option
            return (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setTravelRadius(option)
                  setSavedMessage(null)
                }}
                className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition active:scale-[0.99] ${
                  active
                    ? 'border-amber-500/45 bg-amber-500/15 text-amber-100'
                    : 'border-white/[0.08] bg-white/[0.04] text-white/70 hover:border-white/15'
                }`}
              >
                <span>{TRAVEL_RADIUS_LABELS[option]}</span>
                {active && <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-400" />}
              </button>
            )
          })}
        </div>
      </div>

      {/* Sopstveno ozvučenje */}
      <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-3">
        <div className="flex items-center gap-2.5">
          <Speaker className={`h-4 w-4 ${hasOwnSound ? 'text-emerald-400' : 'text-white/40'}`} />
          <div>
            <p className="text-sm font-medium">Sopstveno ozvučenje</p>
            <p className="text-[11px] text-white/50">
              {hasOwnSound ? 'Donosimo svoju opremu i razglas' : 'Potrebno ozvučenje lokala'}
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={hasOwnSound}
          aria-label="Sopstveno ozvučenje"
          onClick={() => {
            setHasOwnSound((v) => !v)
            setSavedMessage(null)
          }}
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
            onChange={(e) => {
              setStartingPrice(e.target.value)
              setSavedMessage(null)
            }}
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
              onChange={(e) => {
                setInstagram(e.target.value)
                setSavedMessage(null)
              }}
              placeholder="moj_bend"
              className="w-full min-w-0 bg-transparent py-2.5 pl-1 text-sm outline-none placeholder:text-white/30"
            />
          </div>
        </label>
      </div>

      {/* Bio */}
      <label className="block">
        <span className="mb-1 block text-xs text-white/60">O izvođaču / opis nastupa</span>
        <textarea
          rows={4}
          value={bio}
          onChange={(e) => {
            setBio(e.target.value)
            setSavedMessage(null)
          }}
          placeholder="Kratko opiši svoje iskustvo, stil svirke i atmosferu koju praviš..."
          className={`${INPUT_CLASS} resize-none`}
        />
      </label>

      {/* Primjer repertoara */}
      <label className="block">
        <span className="mb-1 block text-xs text-white/60">Primjer repertoara</span>
        <textarea
          rows={3}
          value={repertoire}
          onChange={(e) => {
            setRepertoire(e.target.value)
            setSavedMessage(null)
          }}
          placeholder="npr. Ex-Yu rock, Dino Merlin, Zdravko Čolić, Toma Zdravković, Oliver Dragojević, strani pop/rock..."
          className={`${INPUT_CLASS} resize-none`}
        />
      </label>

      {/* Tehnički uslovi za nastup */}
      <div>
        <span className="mb-1.5 block text-xs text-white/60">
          Tehnički uslovi za nastup (izaberi jednim klikom)
        </span>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {TECHNICAL_RIDER_OPTIONS.map(({ key, label }) => {
            const active = technicalRider.includes(key)
            const Icon = RIDER_ICONS[key]
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => toggleTechnicalRider(key)}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition active:scale-[0.99] ${
                  active
                    ? 'border-amber-500/45 bg-amber-500/15 text-amber-100'
                    : 'border-white/[0.08] bg-white/[0.04] text-white/70 hover:bg-white/[0.07]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${active ? 'text-amber-400' : 'text-white/45'}`}
                  />
                  <span>{label}</span>
                </span>
                {active && <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-400" />}
              </button>
            )
          })}
        </div>
      </div>

      {/* Paketi nastupa (Pricing Tiers) */}
      <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#070A10]/50 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="flex items-center gap-1.5 text-xs font-semibold text-white/85">
              <Package className="h-3.5 w-3.5 text-amber-400" />
              Paketi nastupa (cjenovnik)
            </span>
            <p className="mt-0.5 text-[11px] text-white/50">
              Dodaj do {MAX_PACKAGES} paketa da klijenti odmah vide okvirne cijene i trajanje.
            </p>
          </div>
          <span className="shrink-0 rounded-full border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300 tabular-nums">
            {packages.length}/{MAX_PACKAGES}
          </span>
        </div>

        {/* Brzi šabloni */}
        {packages.length < MAX_PACKAGES && (
          <div className="flex flex-wrap gap-1.5">
            {PACKAGE_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => {
                  setNewPkgName(preset.name)
                  setNewPkgDuration(preset.duration)
                  setNewPkgDesc(preset.description)
                }}
                className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[11px] text-white/70 transition hover:border-amber-500/40 hover:text-amber-300"
              >
                + {preset.name}
              </button>
            ))}
          </div>
        )}

        {packages.length < MAX_PACKAGES && (
          <div className="space-y-2">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={newPkgName}
                onChange={(e) => setNewPkgName(e.target.value)}
                placeholder="Naziv paketa (npr. Klupska svirka)"
                aria-label="Naziv paketa nastupa"
                className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-xs outline-none transition placeholder:text-white/30 focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newPkgDuration}
                  onChange={(e) => setNewPkgDuration(e.target.value)}
                  aria-label="Trajanje paketa"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#0F141F] px-2.5 py-2 text-xs text-white outline-none transition focus:border-amber-500/50"
                >
                  {PACKAGE_DURATIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  step={10}
                  inputMode="numeric"
                  value={newPkgPrice}
                  onChange={(e) => setNewPkgPrice(e.target.value)}
                  placeholder="Cijena (€)"
                  aria-label="Cijena paketa u eurima"
                  className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-xs tabular-nums outline-none transition placeholder:text-white/30 focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
            </div>

            <input
              type="text"
              value={newPkgDesc}
              onChange={(e) => setNewPkgDesc(e.target.value)}
              placeholder="Kratak opis šta je uključeno (opciono)"
              aria-label="Opis paketa"
              className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-xs outline-none transition placeholder:text-white/30 focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20"
            />

            <button
              type="button"
              onClick={handleAddPackage}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20 active:scale-[0.99]"
            >
              <Plus className="h-3.5 w-3.5" />
              Dodaj paket nastupa
            </button>
          </div>
        )}

        {packages.length > 0 && (
          <ul className="space-y-1.5">
            {packages.map((pkg) => (
              <li
                key={pkg.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#0F141F]/90 px-3 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-white">{pkg.name}</span>
                    <span className="rounded-md border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-white/65">
                      {pkg.duration}
                    </span>
                    <span className="rounded-md border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 text-[11px] font-bold text-amber-300 tabular-nums">
                      {pkg.price} €
                    </span>
                  </div>
                  {pkg.description && (
                    <p className="mt-1 text-[11px] leading-relaxed text-white/55">
                      {pkg.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleRemovePackage(pkg.id)}
                  aria-label={`Obriši paket ${pkg.name}`}
                  className="shrink-0 rounded-lg p-1.5 text-white/45 transition hover:bg-rose-500/15 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Najavljeni javni nastupi */}
      <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#070A10]/50 p-3.5">
        <div>
          <span className="flex items-center gap-1.5 text-xs font-semibold text-white/85">
            <Calendar className="h-3.5 w-3.5 text-amber-400" />
            Najavljeni javni nastupi
          </span>
          <p className="mt-0.5 text-[11px] text-white/50">
            Prikazuju se na tvom profilu u sekciji „Gdje nas možete čuti uživo”.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <input
            type="date"
            value={newGigDate}
            min={todayISO()}
            onChange={(e) => setNewGigDate(e.target.value)}
            aria-label="Datum nastupa"
            className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-xs tabular-nums outline-none transition focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20 [color-scheme:dark]"
          />
          <input
            type="text"
            value={newGigVenue}
            onChange={(e) => setNewGigVenue(e.target.value)}
            placeholder="Naziv lokala / kluba"
            aria-label="Naziv lokala ili kluba"
            className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-xs outline-none transition placeholder:text-white/30 focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20"
          />
          <input
            type="text"
            list="svirka-cities"
            value={newGigCity}
            onChange={(e) => setNewGigCity(e.target.value)}
            placeholder="Grad"
            aria-label="Grad nastupa"
            className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-xs outline-none transition placeholder:text-white/30 focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20"
          />
        </div>

        <button
          type="button"
          onClick={handleAddPublicGig}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20 active:scale-[0.99]"
        >
          <Plus className="h-3.5 w-3.5" />
          Dodaj nastup u najavu
        </button>

        {publicGigs.length > 0 && (
          <ul className="space-y-1.5">
            {publicGigs.map((gig) => (
              <li
                key={gig.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#0F141F]/90 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-white tabular-nums">
                    {formatDateShortWithWeekday(gig.date)} • {gig.venue_name}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-white/55">
                    <MapPin className="h-3 w-3 shrink-0 text-amber-400" />
                    {gig.city}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemovePublicGig(gig.id)}
                  aria-label={`Obriši nastup ${gig.venue_name}`}
                  className="shrink-0 rounded-lg p-1.5 text-white/45 transition hover:bg-rose-500/15 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && (
        <p className="rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-400">
          {error}
        </p>
      )}

      {savedMessage && (
        <p className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3 py-2 text-xs font-medium text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {savedMessage}
        </p>
      )}

      <motion.button
        type="submit"
        whileTap={{ scale: 0.98 }}
        disabled={saving}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110 disabled:opacity-50"
      >
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        Sačuvaj profil
      </motion.button>
    </form>
  )
}
