import { supabase } from './supabase'
import { isDirectVideoUrl, parsePromoVideoUrl } from './videoUtils'
import type {
  CalendarBlock,
  CalendarBlockStatus,
  LineupType,
  PerformancePackage,
  PerformerDetails,
  Profile,
  PublicGig,
  TechnicalRiderKey,
  TravelRadius,
  UserRole,
} from '../types/database'
import {
  DEMO_PREFIX,
  getMockBlocks,
  getMockById,
  getMockReviews,
  MOCK_PERFORMERS,
} from '../data/mockPerformers'

/** Verifikovana recenzija sa podacima o organizatoru */
export interface PerformerReviewItem {
  id: string
  rating: number
  comment: string | null
  createdAt: string
  reviewerName: string
  reviewerCity: string | null
  reviewerRole: UserRole
}

/** Objedinjen prikaz izvođača (profiles + performer_details) */
export interface PerformerView {
  id: string
  fullName: string
  city: string
  avatarUrl: string | null
  phoneWhatsapp: string | null
  bio: string | null
  repertoire: string | null
  genres: string[]
  lineupType: LineupType | null
  travelRadius: TravelRadius | null
  hasOwnSound: boolean
  startingPrice: number | null
  coverVideoUrl: string | null
  coverImageUrl: string | null
  galleryUrls: string[]
  instagram: string | null
  technicalRider: string[]
  publicGigs: PublicGig[]
  packages: PerformancePackage[]
  averageRating: number | null
  reviewCount: number
  isClaimed: boolean
  createdBy: string | null
  isDemo: boolean
}

export const MIN_REAL_PERFORMERS = 1

export const LINEUP_LABELS: Record<LineupType, string> = {
  solo: 'Solo',
  duo: 'Duo',
  band: 'Bend',
  dj: 'DJ',
}

export const DISCOVERY_GENRES = [
  'Sve',
  'Pop/Rock',
  'Narodna/Kafana',
  'Akustika',
  'DJ / House',
  'Ex-Yu',
]

export const LINEUP_FILTER_OPTIONS: { value: 'all' | LineupType; label: string }[] = [
  { value: 'all', label: 'Svi' },
  { value: 'solo', label: 'Solo' },
  { value: 'duo', label: 'Duo' },
  { value: 'band', label: 'Bend' },
  { value: 'dj', label: 'DJ' },
]

export const TRAVEL_RADIUS_LABELS: Record<TravelRadius, string> = {
  local: 'Samo matični grad',
  fuel_agreement: 'Putujem uz dogovor za gorivo',
  region: 'Cijeli region',
}

export const TECHNICAL_RIDER_OPTIONS: { key: TechnicalRiderKey; label: string }[] = [
  { key: 'power_220v', label: '2x šuko utičnice (220V) blizu bine' },
  { key: 'stage_space', label: 'Prostor za binu min. 3x2m' },
  { key: 'parking', label: 'Obezbijeđen parking za 1–2 vozila' },
  { key: 'sound_engineer', label: 'Tonac uključen u cijenu' },
  { key: 'covered_stage', label: 'Natkriven prostor (za svirke na otvorenom)' },
  { key: 'mixer_available', label: 'Potrebna mikseta/razglas lokala' },
]

export function isVideoUrl(url: string | null | undefined): url is string {
  return isDirectVideoUrl(url)
}

function toView(
  profile: Profile,
  details: PerformerDetails | undefined,
  ratingStats?: { sum: number; count: number },
): PerformerView {
  const cover = details?.cover_video_url ?? null
  const parsedVideo = parsePromoVideoUrl(cover)
  // Ako je "cover_video_url" YouTube, Instagram ili direktan video, čuvamo ga kao coverVideoUrl;
  // ako je stara slika, tretiramo ga kao coverImageUrl.
  const coverVideoUrl = parsedVideo ? cover : null
  const coverImageUrl =
    (cover && !coverVideoUrl ? cover : null) ?? details?.gallery_urls?.[0] ?? profile.avatar_url ?? null
  const reviewCount = ratingStats?.count ?? 0
  const averageRating =
    reviewCount > 0 ? Math.round(((ratingStats?.sum ?? 0) / reviewCount) * 10) / 10 : null
  return {
    id: profile.id,
    fullName: profile.full_name,
    city: profile.city,
    avatarUrl: profile.avatar_url,
    phoneWhatsapp: profile.phone_whatsapp ?? null,
    bio: details?.bio ?? null,
    repertoire: details?.repertoire ?? null,
    genres: details?.genres ?? [],
    lineupType: details?.lineup_type ?? null,
    travelRadius: details?.travel_radius ?? null,
    hasOwnSound: details?.has_own_sound ?? false,
    startingPrice: details?.starting_price ?? null,
    coverVideoUrl,
    coverImageUrl,
    galleryUrls: Array.isArray(details?.gallery_urls) ? details.gallery_urls : [],
    instagram: details?.instagram_handle ?? null,
    technicalRider: details?.technical_rider ?? [],
    publicGigs: Array.isArray(details?.public_gigs) ? details.public_gigs : [],
    packages: Array.isArray(details?.packages) ? details.packages : [],
    averageRating,
    reviewCount,
    isClaimed: profile.is_claimed ?? true,
    createdBy: profile.created_by ?? null,
    isDemo: false,
  }
}

export async function fetchRealPerformers(): Promise<PerformerView[]> {
  const { data: profiles, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'performer')
    .order('last_active_at', { ascending: false, nullsFirst: false })
  if (error) throw new Error(error.message)
  if (!profiles || profiles.length === 0) return []

  const ids = profiles.map((p) => p.id)
  const [{ data: details, error: detailsError }, { data: reviewRows }] = await Promise.all([
    supabase.from('performer_details').select('*').in('performer_id', ids),
    supabase.from('reviews').select('performer_id, rating').in('performer_id', ids),
  ])
  if (detailsError) throw new Error(detailsError.message)

  const statsById = new Map<string, { sum: number; count: number }>()
  for (const r of reviewRows ?? []) {
    const prev = statsById.get(r.performer_id) ?? { sum: 0, count: 0 }
    statsById.set(r.performer_id, { sum: prev.sum + r.rating, count: prev.count + 1 })
  }

  const byId = new Map((details ?? []).map((d) => [d.performer_id, d]))
  return profiles.map((p) => toView(p, byId.get(p.id), statsById.get(p.id)))
}

/** Učitava nepreuzete (kurirane) katalog profile koje je kreirao zadati korisnik */
export async function fetchCuratedPerformers(curatorId: string): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('created_by', curatorId)
    .eq('role', 'performer')
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data ?? []
}

/** Prikaži demo profile isključivo ako u bazi nema nijednog pravog profila izvođača */
export function withDemoFallback(real: PerformerView[]): PerformerView[] {
  return real.length < MIN_REAL_PERFORMERS ? MOCK_PERFORMERS : real
}

export async function fetchPerformerById(id: string): Promise<PerformerView | null> {
  if (id.startsWith(DEMO_PREFIX)) return getMockById(id)

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', id)
    .eq('role', 'performer')
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!profile) return null

  const [{ data: details, error: detailsError }, { data: reviewRows }] = await Promise.all([
    supabase.from('performer_details').select('*').eq('performer_id', id).maybeSingle(),
    supabase.from('reviews').select('rating').eq('performer_id', id),
  ])
  if (detailsError) throw new Error(detailsError.message)

  const count = reviewRows?.length ?? 0
  const sum = (reviewRows ?? []).reduce((acc, row) => acc + row.rating, 0)

  return toView(profile, details ?? undefined, { sum, count })
}

export async function fetchReviewsForPerformer(performerId: string): Promise<PerformerReviewItem[]> {
  if (performerId.startsWith(DEMO_PREFIX)) return getMockReviews(performerId)

  const { data: rows, error } = await supabase
    .from('reviews')
    .select('*')
    .eq('performer_id', performerId)
    .order('created_at', { ascending: false })
  if (error || !rows || rows.length === 0) return []

  const venueIds = Array.from(new Set(rows.map((r) => r.venue_id)))
  const { data: venueProfiles } = await supabase
    .from('profiles')
    .select('id, full_name, city, role')
    .in('id', venueIds)

  const profileMap = new Map((venueProfiles ?? []).map((p) => [p.id, p]))

  return rows.map((row) => {
    const reviewer = profileMap.get(row.venue_id)
    return {
      id: row.id,
      rating: row.rating,
      comment: row.comment,
      createdAt: row.created_at,
      reviewerName: reviewer?.full_name ?? 'Organizator',
      reviewerCity: reviewer?.city ?? null,
      reviewerRole: reviewer?.role ?? 'venue',
    }
  })
}

/** Status zauzetosti za izabrani datum: performerId → status (nema zapisa = slobodan) */
export async function fetchStatusesForDate(
  performers: PerformerView[],
  date: string,
): Promise<Map<string, CalendarBlockStatus>> {
  const result = new Map<string, CalendarBlockStatus>()

  for (const p of performers.filter((x) => x.isDemo)) {
    const block = getMockBlocks(p.id).find((b) => b.event_date === date)
    if (block) result.set(p.id, block.status)
  }

  const realIds = performers.filter((x) => !x.isDemo).map((x) => x.id)
  if (realIds.length > 0) {
    const { data, error } = await supabase
      .from('calendar_blocks')
      .select('performer_id, status')
      .in('performer_id', realIds)
      .eq('event_date', date)
    if (error) throw new Error(error.message)
    for (const row of data ?? []) {
      // "booked" ima prednost nad "pending"
      if (result.get(row.performer_id) !== 'booked') result.set(row.performer_id, row.status)
    }
  }
  return result
}

/** Vraća skup ID-jeva izvođača koji su slobodni bar jednu noć u zadatom nizu datuma (npr. vikend) */
export async function fetchFreePerformersForDates(
  performers: PerformerView[],
  dates: string[],
): Promise<Set<string>> {
  if (dates.length === 0) return new Set(performers.map((p) => p.id))

  const blockedByPerformer = new Map<string, Set<string>>()

  for (const p of performers.filter((x) => x.isDemo)) {
    const blocks = getMockBlocks(p.id).filter((b) => dates.includes(b.event_date))
    if (blocks.length > 0) {
      blockedByPerformer.set(p.id, new Set(blocks.map((b) => b.event_date)))
    }
  }

  const realIds = performers.filter((x) => !x.isDemo).map((x) => x.id)
  if (realIds.length > 0) {
    const { data, error } = await supabase
      .from('calendar_blocks')
      .select('performer_id, event_date')
      .in('performer_id', realIds)
      .in('event_date', dates)
    if (error) throw new Error(error.message)
    for (const row of data ?? []) {
      const set = blockedByPerformer.get(row.performer_id) ?? new Set<string>()
      set.add(row.event_date)
      blockedByPerformer.set(row.performer_id, set)
    }
  }

  const freeIds = new Set<string>()
  for (const p of performers) {
    const blocked = blockedByPerformer.get(p.id)
    if (!blocked || blocked.size < dates.length) {
      freeIds.add(p.id)
    }
  }
  return freeIds
}

export async function fetchBlocksForPerformer(id: string): Promise<CalendarBlock[]> {
  if (id.startsWith(DEMO_PREFIX)) return getMockBlocks(id)
  const { data, error } = await supabase
    .from('calendar_blocks')
    .select('*')
    .eq('performer_id', id)
  if (error) throw new Error(error.message)
  return data ?? []
}

export async function fetchAcceptedGigsCount(performerId: string): Promise<number> {
  if (performerId.startsWith(DEMO_PREFIX)) return 0
  const { data, error } = await supabase.rpc('get_performer_accepted_bookings_count', {
    p_performer_id: performerId,
  })
  if (error) return 0
  return typeof data === 'number' ? data : 0
}
