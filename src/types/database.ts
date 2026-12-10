export type UserRole = 'performer' | 'venue' | 'client'
export type LineupType = 'solo' | 'duo' | 'band' | 'dj'
export type TravelRadius = 'local' | 'fuel_agreement' | 'region'
export type TechnicalRiderKey =
  | 'power_220v'
  | 'stage_space'
  | 'parking'
  | 'sound_engineer'
  | 'covered_stage'
  | 'mixer_available'
export type CalendarBlockStatus = 'booked' | 'pending'
export type BookingStatus = 'pending' | 'accepted' | 'declined' | 'cancelled'
export type GigListingType = 'sos' | 'tender'
export type ClaimRequestStatus = 'pending' | 'approved' | 'rejected'

export type PublicGig = {
  id: string
  date: string // YYYY-MM-DD
  venue_name: string
  city: string
}

export type PerformancePackage = {
  id: string
  name: string
  duration: string
  price: number
  description?: string | null
}

export type Profile = {
  id: string
  role: UserRole
  full_name: string
  city: string
  phone_whatsapp: string | null
  avatar_url: string | null
  is_pro: boolean
  is_claimed: boolean
  created_by: string | null
  last_active_at: string | null
  created_at: string
}

export type PerformerDetails = {
  performer_id: string
  bio: string | null
  repertoire: string | null
  genres: string[]
  lineup_type: LineupType | null
  travel_radius: TravelRadius | null
  has_own_sound: boolean
  starting_price: number | null
  cover_video_url: string | null
  gallery_urls: string[]
  instagram_handle: string | null
  technical_rider: string[] | null
  public_gigs: PublicGig[] | null
  packages: PerformancePackage[] | null
}

export type CalendarBlock = {
  id: string
  performer_id: string
  event_date: string // YYYY-MM-DD
  status: CalendarBlockStatus
  venue_name: string | null
  booking_id: string | null
}

export type Booking = {
  id: string
  venue_id: string
  performer_id: string
  event_date: string // YYYY-MM-DD
  start_time: string | null // HH:MM:SS
  location_city: string
  venue_name_snapshot: string
  message: string | null
  offered_price: number | null
  status: BookingStatus
  created_at: string
}

export type EmergencyGig = {
  id: string
  venue_id: string
  city: string
  event_date: string // YYYY-MM-DD
  genres_needed: string[]
  budget: number | null
  notes: string | null
  is_active: boolean
  listing_type: GigListingType
  event_type: string | null
  guest_count: number | null
  contact_phone: string | null
  created_at: string
}

export type Review = {
  id: string
  booking_id: string
  performer_id: string
  venue_id: string
  rating: number
  comment: string | null
  created_at: string
}

export type ClaimRequest = {
  id: string
  performer_id: string
  performer_name_snapshot: string
  contact_instagram_or_phone: string
  contact_email: string | null
  note: string | null
  requester_user_id: string | null
  status: ClaimRequestStatus
  created_at: string
}

type Table<Row, Required extends keyof Row = never> = {
  Row: Row
  Insert: Pick<Row, Required> & Partial<Omit<Row, Required>>
  Update: Partial<Row>
  Relationships: []
}

export interface Database {
  public: {
    Tables: {
      profiles: Table<Profile, 'role' | 'full_name' | 'city'>
      performer_details: Table<PerformerDetails, 'performer_id'>
      calendar_blocks: Table<CalendarBlock, 'performer_id' | 'event_date' | 'status'>
      bookings: Table<Booking, 'venue_id' | 'performer_id' | 'event_date' | 'location_city' | 'venue_name_snapshot'>
      emergency_gigs: Table<EmergencyGig, 'venue_id' | 'city' | 'event_date'>
      reviews: Table<Review, 'booking_id' | 'performer_id' | 'venue_id' | 'rating'>
      claim_requests: Table<
        ClaimRequest,
        'performer_id' | 'performer_name_snapshot' | 'contact_instagram_or_phone'
      >
    }
    Views: { [_ in never]: never }
    Functions: {
      get_performer_accepted_bookings_count: {
        Args: { p_performer_id: string }
        Returns: number
      }
    }
    Enums: {
      user_role: UserRole
      lineup_type: LineupType
      calendar_block_status: CalendarBlockStatus
      booking_status: BookingStatus
    }
    CompositeTypes: { [_ in never]: never }
  }
}

export const STORAGE_BUCKET = 'performer-media'
