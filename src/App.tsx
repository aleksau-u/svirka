import { lazy, Suspense, useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { AuthProvider, useAuth } from './context/AuthContext'
import BottomNav, { DesktopHeader } from './components/BottomNav'
import PwaInstallBanner from './components/PwaInstallBanner'
import DiscoveryPage from './pages/DiscoveryPage'
import { navigate, performerPath, useRoute } from './lib/router'
import { useUnreadInquiriesCount } from './hooks/useUnreadInquiriesCount'

const AuthModal = lazy(() => import('./components/AuthModal'))
const OnboardingScreen = lazy(() => import('./components/OnboardingScreen'))
const PerformerProfilePage = lazy(() => import('./pages/PerformerProfilePage'))
const InquiriesPage = lazy(() => import('./pages/InquiriesPage'))
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })),
)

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
  const inquiriesBadgeCount = useUnreadInquiriesCount(profile, route.name === 'inquiries')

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
      />

      <main className="mx-auto w-full max-w-[480px] pb-20 md:max-w-5xl md:px-6 md:pb-12">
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
      </main>

      <BottomNav
        route={route}
        onSelect={handleTabSelect}
        inquiriesBadgeCount={inquiriesBadgeCount}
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
        <Shell />
      </div>
    </AuthProvider>
  )
}

export default App
