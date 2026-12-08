import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { todayISO } from '../lib/dates'
import type { Profile } from '../types/database'

const SEEN_KEY_PREFIX = 'svirka:inquiriesSeenAt:'

function getSeenAt(profileId: string): string | null {
  try {
    return localStorage.getItem(`${SEEN_KEY_PREFIX}${profileId}`)
  } catch {
    return null
  }
}

function markSeenNow(profileId: string) {
  try {
    localStorage.setItem(`${SEEN_KEY_PREFIX}${profileId}`, new Date().toISOString())
  } catch {
    // ignore storage errors
  }
}

async function fetchBadgeCount(profile: Profile): Promise<number> {
  if (profile.role === 'performer') {
    const { count, error } = await supabase
      .from('bookings')
      .select('id', { count: 'exact', head: true })
      .eq('performer_id', profile.id)
      .eq('status', 'pending')
    if (error) return 0
    return count ?? 0
  }

  // Za organizatore (lokal / privatno lice): broj prihvaćenih upita koji nisu još viđeni
  const seenAt = getSeenAt(profile.id)
  let query = supabase
    .from('bookings')
    .select('id', { count: 'exact', head: true })
    .eq('venue_id', profile.id)
    .eq('status', 'accepted')

  if (seenAt) {
    query = query.gt('created_at', seenAt)
  } else {
    query = query.gte('event_date', todayISO())
  }

  const { count, error } = await query
  if (error) return 0
  return count ?? 0
}

export function useUnreadInquiriesCount(
  profile: Profile | null,
  isOnInquiriesPage: boolean,
): number {
  const [rawCount, setRawCount] = useState(0)

  const profileId = profile?.id ?? null
  const role = profile?.role ?? null
  const isOrganizer = role === 'venue' || role === 'client'

  useEffect(() => {
    if (!profileId || !isOrganizer || !isOnInquiriesPage) return
    markSeenNow(profileId)
  }, [profileId, isOrganizer, isOnInquiriesPage])

  useEffect(() => {
    if (!profile) return

    let cancelled = false

    const refresh = () => {
      fetchBadgeCount(profile).then((c) => {
        if (!cancelled) setRawCount(c)
      })
    }

    refresh()

    const filterCol = profile.role === 'performer' ? 'performer_id' : 'venue_id'
    const channel = supabase
      .channel(`nav-bookings-badge:${profile.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bookings',
          filter: `${filterCol}=eq.${profile.id}`,
        },
        refresh,
      )
      .subscribe()

    return () => {
      cancelled = true
      void supabase.removeChannel(channel)
    }
  }, [profile])

  if (!profile) return 0
  if (isOrganizer && isOnInquiriesPage) return 0
  return rawCount
}
