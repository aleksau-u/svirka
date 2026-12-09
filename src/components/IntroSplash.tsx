import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'

const INTRO_STORAGE_KEY = 'svirka:introSeen'
const INTRO_DURATION_MS = 1100
const WORDMARK_LETTERS = ['V', 'I', 'R', 'K', 'A'] as const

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
          initial={{ opacity: 1, scale: 1 }}
          exit={{
            opacity: 0,
            scale: 1.05,
            transition: { duration: 0.3, ease: 'easeOut' },
          }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#070A10] px-6 select-none"
        >
          {/* 1. Kružni dvobojni glow (cijan + zlatno-narandžasti sjaj) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.45 }}
            animate={{
              opacity: [0, 0.85, 0.65, 1, 0.7],
              scale: [0.45, 1.05, 1, 1.18, 1.08],
            }}
            transition={{
              duration: 1.05,
              times: [0, 0.36, 0.62, 0.78, 1],
              ease: 'easeOut',
            }}
            className="pointer-events-none absolute h-72 w-72 rounded-full bg-[radial-gradient(circle_at_32%_35%,rgba(251,146,60,0.34),transparent_56%),radial-gradient(circle_at_68%_65%,rgba(34,211,238,0.34),transparent_58%)] blur-3xl"
          />

          {/* 2. Pulsirajući talas sjaja (glow flash) u trenutku spajanja [Logo S] + VIRKA */}
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: [0, 0.75, 0], scale: [0.7, 1.25, 1.4] }}
            transition={{ delay: 0.66, duration: 0.42, ease: 'easeOut' }}
            className="pointer-events-none absolute h-28 w-80 rounded-full bg-gradient-to-r from-amber-400/45 via-white/30 to-cyan-400/45 blur-2xl"
          />

          <div className="relative flex flex-col items-center">
            {/* Logo-to-Wordmark lockup: [S-Logo] + V I R K A */}
            <motion.div
              animate={{
                filter: [
                  'drop-shadow(0 0 18px rgba(34,211,238,0.22))',
                  'drop-shadow(0 0 26px rgba(251,191,36,0.4))',
                  'drop-shadow(0 0 34px rgba(34,211,238,0.48))',
                  'drop-shadow(0 0 18px rgba(34,211,238,0.28))',
                ],
              }}
              transition={{ duration: 1.05, times: [0, 0.4, 0.76, 1], ease: 'easeOut' }}
              className="relative flex items-center justify-center"
            >
              {/* Početno slovo "S" — 360° rotacija + scale-up (0.0s - 0.4s), zatim klizi ulijevo */}
              <motion.div
                initial={{ opacity: 0, scale: 0.45, rotate: -360 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{
                  rotate: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
                  scale: { type: 'spring', stiffness: 280, damping: 20 },
                  opacity: { duration: 0.25, ease: 'easeOut' },
                }}
                className="relative z-20 shrink-0"
              >
                <img
                  src="/logo.svg"
                  alt="Svirka"
                  className="h-12 w-12 object-contain sm:h-14 sm:w-14"
                />
              </motion.div>

              {/* Slova "VIRKA" se odmotavaju iz desne ivice logotipa (0.4s - 0.7s) */}
              <motion.div
                initial={{ width: 0, marginLeft: 0 }}
                animate={{ width: 'auto', marginLeft: 4 }}
                transition={{
                  delay: 0.38,
                  duration: 0.32,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="relative z-10 flex items-center overflow-hidden py-1 pr-1"
              >
                <div className="flex items-center font-bold uppercase tracking-wider text-white text-[2.35rem] leading-none sm:text-[2.85rem]">
                  {WORDMARK_LETTERS.map((letter, idx) => (
                    <motion.span
                      key={letter}
                      initial={{ opacity: 0, x: -20, filter: 'blur(8px)' }}
                      animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                      transition={{
                        delay: 0.4 + idx * 0.05,
                        duration: 0.22,
                        ease: 'easeOut',
                      }}
                      className="inline-block will-change-transform"
                    >
                      {letter}
                    </motion.span>
                  ))}
                </div>
              </motion.div>
            </motion.div>

            {/* Suptilna linija koja se širi + diskretan tagline */}
            <motion.span
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ delay: 0.64, duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="mt-3.5 h-[2px] w-44 origin-center rounded-full bg-gradient-to-r from-amber-400 via-white/85 to-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.45)]"
            />
            <motion.p
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.72, duration: 0.26, ease: 'easeOut' }}
              className="mt-2.5 text-[11px] font-medium uppercase tracking-[0.26em] text-white/55"
            >
              Bukiranje izvođača uživo
            </motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
