import { useEffect, useMemo, useState } from 'react'
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { ArrowRight, MapPin, Music2, Star, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { ALL_CITIES_OPTION, getCityCoordinates } from '../data/locations'
import { LINEUP_LABELS, type PerformerView } from '../lib/performers'

export interface MapPerformerItem {
  performer: PerformerView
  distanceKm: number | null
}

interface PerformersMapProps {
  items: MapPerformerItem[]
  selectedCity: string
  onOpenPerformer: (id: string) => void
}

const REGION_CENTER: [number, number] = [44.0, 18.7]
const REGION_ZOOM = 6

function createPricePinIcon(price: number | null, active: boolean): L.DivIcon {
  const label = price != null ? `${price} €` : 'Na upit'
  const bg = active ? '#22D3EE' : '#0F141F'
  const color = active ? '#020617' : '#67E8F9'
  const border = active ? '1.5px solid #A5F3FC' : '1px solid rgba(34, 211, 238, 0.6)'
  const shadow = active
    ? '0 0 0 5px rgba(34, 211, 238, 0.28), 0 12px 26px rgba(0, 0, 0, 0.72)'
    : 'inset 0 1px 0 0 rgba(255, 255, 255, 0.08), 0 6px 18px rgba(0, 0, 0, 0.62)'
  const scale = active ? 'scale(1.1)' : 'scale(1)'
  const activeClass = active ? 'pin-pill pin-pill--active' : 'pin-pill'

  return L.divIcon({
    className: 'svirka-price-pin',
    iconSize: [78, 32],
    iconAnchor: [39, 16],
    html: `
      <div class="${activeClass}" style="
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 5px 11px;
        border-radius: 9999px;
        background: ${bg};
        border: ${border};
        box-shadow: ${shadow};
        color: ${color};
        font-size: 12px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        letter-spacing: -0.01em;
        white-space: nowrap;
        transform: ${scale};
        transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
        cursor: pointer;
      ">
        ${label}
      </div>
    `,
  })
}

function MapViewportController({
  points,
  selectedCity,
}: {
  points: [number, number][]
  selectedCity: string
}) {
  const map = useMap()

  useEffect(() => {
    if (selectedCity !== ALL_CITIES_OPTION) {
      const coords = getCityCoordinates(selectedCity)
      if (coords) {
        map.flyTo([coords.lat, coords.lng], 9, { duration: 0.7 })
        return
      }
    }

    if (points.length === 1) {
      map.flyTo(points[0], 9, { duration: 0.7 })
    } else if (points.length > 1) {
      const bounds = L.latLngBounds(points)
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 10 })
    } else {
      map.flyTo(REGION_CENTER, REGION_ZOOM, { duration: 0.6 })
    }
  }, [map, points, selectedCity])

  return null
}

export default function PerformersMap({
  items,
  selectedCity,
  onOpenPerformer,
}: PerformersMapProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const plotted = useMemo(() => {
    const cityBuckets = new Map<string, number>()

    return items
      .map((item) => {
        const coords = getCityCoordinates(item.performer.city)
        if (!coords) return null

        const key = item.performer.city.toLowerCase()
        const idx = cityBuckets.get(key) ?? 0
        cityBuckets.set(key, idx + 1)

        // Blagi kružni pomak kada više izvođača dijeli isti grad kako bi svi pinovi bili klikabilni
        const angle = idx * 1.4
        const radius = idx === 0 ? 0 : 0.018 * Math.ceil(idx / 4)
        const lat = coords.lat + Math.sin(angle) * radius
        const lng = coords.lng + Math.cos(angle) * radius

        return {
          ...item,
          position: [lat, lng] as [number, number],
        }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
  }, [items])

  const selectedItem = useMemo(
    () => plotted.find((p) => p.performer.id === selectedId) ?? null,
    [plotted, selectedId],
  )

  const points = useMemo(() => plotted.map((p) => p.position), [plotted])

  return (
    <div className="relative h-[66vh] min-h-[440px] w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#070A10] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_20px_50px_rgba(0,0,0,0.6)] md:h-[70vh]">
      <MapContainer
        center={REGION_CENTER}
        zoom={REGION_ZOOM}
        scrollWheelZoom
        className="dark-map h-full w-full"
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />

        <MapViewportController points={points} selectedCity={selectedCity} />

        {plotted.map(({ performer, position }) => {
          const active = performer.id === selectedId
          return (
            <Marker
              key={performer.id}
              position={position}
              zIndexOffset={active ? 1000 : 0}
              icon={createPricePinIcon(performer.startingPrice, active)}
              eventHandlers={{
                click: () => setSelectedId(performer.id),
              }}
            />
          )
        })}
      </MapContainer>

      {/* Brojač pinova u gornjem desnom uglu */}
      <div className="pointer-events-none absolute right-3 top-3 z-[400] rounded-full border border-white/[0.08] bg-[#070A10]/80 px-3 py-1.5 text-xs font-medium text-white/75 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
        <span className="tabular-nums font-semibold text-cyan-400">{plotted.length}</span> na mapi
      </div>

      {/* Animirana kompaktna kartica izvođača pri kliku na pin */}
      <AnimatePresence>
        {selectedItem && (
          <motion.div
            key={selectedItem.performer.id}
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="absolute inset-x-3 bottom-3 z-[500] mx-auto max-w-md overflow-hidden rounded-2xl border border-cyan-500/35 bg-[#0F141F]/95 p-3 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_24px_60px_rgba(0,0,0,0.85)] backdrop-blur-xl"
          >
            <div className="flex items-center gap-3">
              {/* Slika */}
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-white/[0.08] bg-gradient-to-br from-cyan-600/35 to-[#070A10]">
                {selectedItem.performer.coverImageUrl || selectedItem.performer.avatarUrl ? (
                  <img
                    src={
                      selectedItem.performer.coverImageUrl ??
                      selectedItem.performer.avatarUrl ??
                      undefined
                    }
                    alt={selectedItem.performer.fullName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Music2 className="h-7 w-7 text-cyan-400/50" />
                  </div>
                )}
              </div>

              {/* Detalji */}
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <h3 className="truncate text-sm font-bold text-white">
                      {selectedItem.performer.fullName}
                    </h3>
                    {selectedItem.performer.isDemo && (
                      <span className="shrink-0 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-200">
                        Demo primjer
                      </span>
                    )}
                  </div>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setSelectedId(null)}
                    aria-label="Zatvori pregled"
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.06] text-white/65 transition hover:bg-white/15 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </motion.button>
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-white/70">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-cyan-400" />
                    {selectedItem.distanceKm != null && selectedItem.distanceKm > 0 ? (
                      <span className="tabular-nums">
                        ~{selectedItem.distanceKm} km • {selectedItem.performer.city}
                      </span>
                    ) : (
                      selectedItem.performer.city
                    )}
                  </span>
                  {selectedItem.performer.averageRating != null &&
                    selectedItem.performer.reviewCount > 0 && (
                      <span className="inline-flex items-center gap-1 font-semibold text-cyan-400 tabular-nums">
                        <Star className="h-3 w-3 fill-cyan-400 text-cyan-400" />
                        {selectedItem.performer.averageRating.toFixed(1)}
                        <span className="text-[10px] font-normal text-white/50">
                          ({selectedItem.performer.reviewCount})
                        </span>
                      </span>
                    )}
                  {selectedItem.performer.lineupType && (
                    <span className="rounded-md border border-cyan-500/35 bg-cyan-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-300">
                      {LINEUP_LABELS[selectedItem.performer.lineupType]}
                    </span>
                  )}
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  {selectedItem.performer.startingPrice != null ? (
                    <span className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2 py-0.5 text-sm font-bold text-cyan-300 tabular-nums">
                      od {selectedItem.performer.startingPrice} €
                    </span>
                  ) : (
                    <span className="text-xs text-white/50">Cijena na upit</span>
                  )}

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => onOpenPerformer(selectedItem.performer.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 px-3 py-1.5 text-xs font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
                  >
                    Otvori profil
                    <ArrowRight className="h-3.5 w-3.5" />
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
