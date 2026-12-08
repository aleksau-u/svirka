import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/database'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Nedostaju VITE_SUPABASE_URL ili VITE_SUPABASE_ANON_KEY u .env.local',
  )
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey)
