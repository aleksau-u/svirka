import { supabase } from './supabase'
import type { EmergencyGig, Profile } from '../types/database'

export interface EmergencyGigsFetchResult {
  gigs: EmergencyGig[]
  venues: Map<string, Profile>
  error: string | null
}

export async function fetchEmergencyGigsData(): Promise<EmergencyGigsFetchResult> {
  const { data, error: queryError } = await supabase
    .from('emergency_gigs')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false })

  if (queryError) {
    return {
      gigs: [],
      venues: new Map(),
      error: `Greška pri učitavanju oglasa: ${queryError.message}`,
    }
  }

  const rows = data ?? []
  const venueIds = Array.from(new Set(rows.map((g) => g.venue_id)))
  const map = new Map<string, Profile>()

  if (venueIds.length > 0) {
    const { data: venueProfiles } = await supabase
      .from('profiles')
      .select('*')
      .in('id', venueIds)

    for (const v of venueProfiles ?? []) {
      map.set(v.id, v)
    }
  }

  return { gigs: rows, venues: map, error: null }
}
