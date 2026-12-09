import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'

const INTRO_STORAGE_KEY = 'svirka:introSeen'
const INTRO_DURATION_MS = 1000

function shouldShowIntro(): boolean {
  if (typeof window === 'undefined') return false
  // Preskoči na direktnim /performer/:id (ili #/performer/:id) linkovima
  if (
    window.location.pathname.startsWith('/performer/') ||
    window.location.hash.startsWith('#/performer/')
  ) {
    return false
  }
  try {
    if (window.sessionStorage.getItem(INTRO_STORAGE_KEY) === '1') return false
    window.sessionStorage.setItem(INTRO_STORAGE_KEY, '1')
    return true
  } catch {
    return false
  }
}

export default function IntroSplash() {
  const [visible, setVisible] = useState<boolean>(() => shouldShowIntro())

  useEffect(() => {
    if (!visible) return
    const timer = window.setTimeout(() => {
      setVisible(false)
    }, INTRO_DURATION_MS)
    return () => window.clearTimeout(timer)
  }, [visible])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="svirka-intro-splash"
          aria-hidden="true"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.28, ease: 'easeOut' } }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#070A10]"
        >
          {/* Ambijentalni dvobojni sjaj (Amber Gold + Electric Cyan) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1.08 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute h-64 w-64 rounded-full bg-gradient-to-tr from-amber-500/25 via-transparent to-cyan-400/25 blur-3xl"
          />

          <div className="relative flex flex-col items-center gap-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.78 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 22 }}
              className="relative"
            >
              <img
                src="/logo.svg"
                alt="Svirka"
                className="relative h-24 w-24 object-contain drop-shadow-[0_0_28px_rgba(34,211,238,0.28)]"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.14, duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center gap-2"
            >
              <span className="pl-[0.28em] text-2xl font-extrabold tracking-[0.28em] text-white">
                SVIRKA
              </span>
              <motion.span
                initial={{ scaleX: 0, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                transition={{ delay: 0.24, duration: 0.45, ease: 'easeOut' }}
                className="h-0.5 w-16 origin-center rounded-full bg-gradient-to-r from-amber-400 via-white/80 to-cyan-400"
              />
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
