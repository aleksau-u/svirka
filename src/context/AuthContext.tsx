import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type { Profile } from '../types/database'

interface AuthResult {
  error: string | null
}

interface SignUpResult extends AuthResult {
  /** true kada je potrebna potvrda emaila pre prve prijave */
  needsEmailConfirmation: boolean
}

interface AuthContextValue {
  session: Session | null
  user: User | null
  profile: Profile | null
  /** true dok se učitava sesija ili profil */
  loading: boolean
  signIn: (email: string, password: string) => Promise<AuthResult>
  signInWithGoogle: () => Promise<AuthResult>
  signUp: (email: string, password: string) => Promise<SignUpResult>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

function translateAuthError(message: string): string {
  const m = message.toLowerCase()
  if (m.includes('invalid login credentials')) return 'Pogrešan email ili lozinka.'
  if (m.includes('email not confirmed')) return 'Email još nije potvrđen. Proveri inbox.'
  if (m.includes('user already registered')) return 'Nalog sa ovim emailom već postoji.'
  if (m.includes('password should be at least'))
    return 'Lozinka mora imati najmanje 6 karaktera.'
  if (m.includes('rate limit')) return 'Previše pokušaja. Pokušaj ponovo za par minuta.'
  if (m.includes('invalid') && m.includes('email')) return 'Email adresa nije ispravna.'
  if (m.includes('provider is not enabled') || m.includes('unsupported provider'))
    return 'Google prijava još nije aktivirana na projektu. Koristi email ili uključi Google u Supabase postavkama.'
  return message
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [sessionLoading, setSessionLoading] = useState(true)
  const [profileLoading, setProfileLoading] = useState(false)

  const user = session?.user ?? null
  const userId = user?.id ?? null

  // Praćenje sesije
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setSessionLoading(false)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      setSessionLoading(false)
    })

    return () => sub.subscription.unsubscribe()
  }, [])

  const fetchProfile = useCallback(async (id: string): Promise<Profile | null> => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', id)
      .maybeSingle()
    if (error) {
      console.error('Greška pri učitavanju profila:', error.message)
      return null
    }
    return data
  }, [])

  // Učitavanje profila kad se promeni korisnik
  useEffect(() => {
    if (!userId) {
      setProfile(null)
      setProfileLoading(false)
      return
    }
    let cancelled = false
    setProfileLoading(true)
    fetchProfile(userId).then((p) => {
      if (cancelled) return
      setProfile(p)
      setProfileLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [userId, fetchProfile])

  const refreshProfile = useCallback(async () => {
    if (!userId) {
      setProfile(null)
      return
    }
    setProfile(await fetchProfile(userId))
  }, [userId, fetchProfile])

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error: error ? translateAuthError(error.message) : null }
  }, [])

  const signInWithGoogle = useCallback(async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
        queryParams: {
          prompt: 'select_account',
        },
      },
    })
    return { error: error ? translateAuthError(error.message) : null }
  }, [])

  const signUp = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) {
      return { error: translateAuthError(error.message), needsEmailConfirmation: false }
    }
    return { error: null, needsEmailConfirmation: !data.session }
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setProfile(null)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user,
      profile,
      loading: sessionLoading || profileLoading,
      signIn,
      signInWithGoogle,
      signUp,
      signOut,
      refreshProfile,
    }),
    [
      session,
      user,
      profile,
      sessionLoading,
      profileLoading,
      signIn,
      signInWithGoogle,
      signUp,
      signOut,
      refreshProfile,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth mora biti korišćen unutar <AuthProvider>')
  return ctx
}
