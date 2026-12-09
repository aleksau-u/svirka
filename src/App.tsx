import { lazy, Suspense, useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { AuthProvider, useAuth } from './context/AuthContext'
import BottomNav, { DesktopHeader } from './components/BottomNav'
import IntroSplash from './components/IntroSplash'
import PwaInstallBanner from './components/PwaInstallBanner'
import DiscoveryPage, { type HomeRoleMode } from './pages/DiscoveryPage'
import type { LegalTab } from './components/LegalModal'
import { navigate, performerPath, useRoute } from './lib/router'
import { useUnreadInquiriesCount } from './hooks/useUnreadInquiriesCount'

const AuthModal = lazy(() => import('./components/AuthModal'))
const OnboardingScreen = lazy(() => import('./components/OnboardingScreen'))
const PerformerProfilePage = lazy(() => import('./pages/PerformerProfilePage'))
const InquiriesPage = lazy(() => import('./pages/InquiriesPage'))
const LegalModal = lazy(() => import('./components/LegalModal'))
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })),
)

const CURRENT_YEAR = new Date().getFullYear()

function getInitialLegalTab(): LegalTab | null {
  if (typeof window === 'undefined') return null
  const param = new URLSearchParams(window.location.search).get('legal')
  if (param === 'terms' || param === 'privacy' || param === 'contact') return param
  return null
}

function PageLoader() {
  return (
    <div className="flex min-h-[55vh] items-center justify-center">
      <Loader2 className="h-7 w-7 animate-spin text-cyan-400" />
    </div>
  )
}

function Shell() {
  const { user, profile, loading } = useAuth()
  const route = useRoute()
  const [showAuth, setShowAuth] = useState(false)
  const [homeRole, setHomeRole] = useState<HomeRoleMode>('organizer')
  const [legalTab, setLegalTab] = useState<LegalTab | null>(() => getInitialLegalTab())
  const inquiriesBadgeCount = useUnreadInquiriesCount(profile, route.name === 'inquiries')

  const isPerformerAccent =
    route.name === 'explore' ? homeRole === 'performer' : profile?.role === 'performer'
  const navAccent = isPerformerAccent ? 'performer' : 'organizer'

  const routeKey = route.name === 'performer' ? `performer:${route.id}` : route.name

  // Skroluj na vrh pri promjeni rute
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [routeKey])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
      </div>
    )
  }

  // Ulogovan, ali bez profila → Onboarding
  if (user && !profile) {
    return (
      <motion.div
        key="onboarding-screen"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="mx-auto max-w-[480px]"
      >
        <Suspense fallback={<PageLoader />}>
          <OnboardingScreen />
        </Suspense>
      </motion.div>
    )
  }

  // Gost tražio prijavu (preko Profil taba ili CTA dugmeta)
  if (!user && (showAuth || route.name === 'profile')) {
    return (
      <motion.div
        key="auth-modal-screen"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="mx-auto max-w-[480px]"
      >
        <Suspense fallback={<PageLoader />}>
          <AuthModal
            onContinueAsGuest={() => {
              setShowAuth(false)
              if (route.name === 'profile') navigate('/')
            }}
          />
        </Suspense>
      </motion.div>
    )
  }

  function handleTabSelect(tab: 'explore' | 'inquiries' | 'profile') {
    if (tab === 'profile' && !user) {
      setShowAuth(true)
      return
    }
    if (tab === 'explore') navigate('/')
    else if (tab === 'inquiries') navigate('/inquiries')
    else navigate('/profile')
  }

  return (
    <div className="min-h-screen">
      <DesktopHeader
        route={route}
        onSelect={handleTabSelect}
        inquiriesBadgeCount={inquiriesBadgeCount}
        accent={navAccent}
      />

      <main className="mx-auto w-full max-w-[480px] pb-24 md:max-w-5xl md:px-6 md:pb-12">
        <PwaInstallBanner />
        <Suspense fallback={<PageLoader />}>
          <AnimatePresence mode="wait">
            <motion.div
              key={routeKey}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              {route.name === 'explore' && (
                <DiscoveryPage
                  homeRole={homeRole}
                  onHomeRoleChange={setHomeRole}
                  onOpenPerformer={(id) => navigate(performerPath(id))}
                  onRequireAuth={() => setShowAuth(true)}
                />
              )}
              {route.name === 'performer' && (
                <PerformerProfilePage
                  performerId={route.id}
                  onBack={() => navigate('/')}
                  onRequireAuth={() => setShowAuth(true)}
                />
              )}
              {route.name === 'inquiries' && (
                <InquiriesPage onRequireAuth={() => setShowAuth(true)} />
              )}
              {route.name === 'profile' && <ProfilePage onSignInClick={() => setShowAuth(true)} />}
            </motion.div>
          </AnimatePresence>
        </Suspense>

        {/* Diskretan footer sa pravnim dokumentima i kontaktom */}
        {route.name !== 'performer' && (
          <footer className="mt-8 border-t border-white/[0.06] px-4 pb-8 pt-5 text-center md:px-0">
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] font-medium text-white/45">
              <button
                type="button"
                onClick={() => setLegalTab('terms')}
                className="transition hover:text-cyan-300"
              >
                Uslovi korišćenja
              </button>
              <span aria-hidden="true" className="text-white/20">
                ·
              </span>
              <button
                type="button"
                onClick={() => setLegalTab('privacy')}
                className="transition hover:text-cyan-300"
              >
                Politika privatnosti
              </button>
              <span aria-hidden="true" className="text-white/20">
                ·
              </span>
              <button
                type="button"
                onClick={() => setLegalTab('contact')}
                className="transition hover:text-cyan-300"
              >
                Kontakt / Podrška
              </button>
            </div>
            <p className="mt-2 text-[10px] text-white/30">
              © {CURRENT_YEAR} Svirka · Direktno bukiranje muzike bez provizije
            </p>
          </footer>
        )}
      </main>

      <Suspense fallback={null}>
        {legalTab && (
          <LegalModal
            key={legalTab}
            open
            initialTab={legalTab}
            onClose={() => {
              setLegalTab(null)
              if (window.location.search.includes('legal=')) {
                window.history.replaceState(null, '', window.location.pathname + window.location.hash)
              }
            }}
          />
        )}
      </Suspense>

      <BottomNav
        route={route}
        onSelect={handleTabSelect}
        inquiriesBadgeCount={inquiriesBadgeCount}
        accent={navAccent}
      />
    </div>
  )
}

function App() {
  return (
    <AuthProvider>
      <div className="relative min-h-screen bg-[#070A10] text-white selection:bg-cyan-500/30 selection:text-cyan-100">
        {/* Dva suptilna, sporo-pulsirajuća hladna ambijentalna snopa (Electric Cyan & Cobalt) */}
        <div
          aria-hidden="true"
          className="stage-beam-1 pointer-events-none fixed inset-0 -z-10"
        />
        <div
          aria-hidden="true"
          className="stage-beam-2 pointer-events-none fixed inset-0 -z-10"
        />
        <IntroSplash />
        <Shell />
      </div>
    </AuthProvider>
  )
}

export default App
