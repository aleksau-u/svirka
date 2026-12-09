import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'

const INTRO_STORAGE_KEY = 'svirka:introSeen'
// 1.8s aktivna animacija + 0.4s glatki izlazak = 2.2s ukupno
const INTRO_DURATION_MS = 1800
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
            scale: 1.04,
            transition: { duration: 0.4, ease: 'easeOut' },
          }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#070A10] px-6 select-none"
        >
          {/* Kružni cijan + zlatno-narandžasti glow (0.0s - 1.8s) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.45 }}
            animate={{
              opacity: [0, 0.85, 0.65, 0.95, 0.72],
              scale: [0.45, 1.05, 1, 1.16, 1.06],
            }}
            transition={{
              duration: 1.75,
              times: [0, 0.28, 0.58, 0.72, 1],
              ease: 'easeOut',
            }}
            className="pointer-events-none absolute h-80 w-80 rounded-full bg-[radial-gradient(circle_at_30%_35%,rgba(34,211,238,0.34),transparent_56%),radial-gradient(circle_at_70%_65%,rgba(251,146,60,0.34),transparent_58%)] blur-3xl"
          />

          {/* Blagi pulsirajući talas sjaja u pauzi za čitanje (1.1s - 1.8s) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.75 }}
            animate={{ opacity: [0, 0.65, 0.25, 0.45], scale: [0.75, 1.18, 1.08, 1.14] }}
            transition={{ delay: 1.05, duration: 0.75, ease: 'easeInOut' }}
            className="pointer-events-none absolute h-28 w-80 rounded-full bg-gradient-to-r from-cyan-400/35 via-sky-300/25 to-amber-400/35 blur-2xl"
          />

          <div className="relative flex flex-col items-center">
            {/* Spojeni [Logo S] + VIRKA znak — isti gradijent i font kao u Headeru */}
            <motion.div
              animate={{
                filter: [
                  'drop-shadow(0 0 18px rgba(34,211,238,0.24))',
                  'drop-shadow(0 0 26px rgba(251,191,36,0.38))',
                  'drop-shadow(0 0 32px rgba(34,211,238,0.44))',
                  'drop-shadow(0 0 22px rgba(251,191,36,0.3))',
                ],
              }}
              transition={{ duration: 1.75, times: [0, 0.3, 0.68, 1], ease: 'easeInOut' }}
              className="relative flex items-center justify-center"
            >
              {/* 0.0s - 0.5s: Logo "S" u centru uz 360° rotaciju i scale-up */}
              <motion.div
                initial={{ opacity: 0, scale: 0.45, rotate: -360 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{
                  rotate: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
                  scale: { type: 'spring', stiffness: 250, damping: 20 },
                  opacity: { duration: 0.28, ease: 'easeOut' },
                }}
                className="relative z-20 shrink-0"
              >
                <img
                  src="/logo.svg"
                  alt=""
                  className="h-12 w-12 object-contain sm:h-14 sm:w-14"
                />
              </motion.div>

              {/* 0.5s - 1.1s: Logo glatko klizi ulijevo dok izlaze slova V - I - R - K - A */}
              <motion.div
                initial={{ width: 0, marginLeft: 0 }}
                animate={{ width: 'auto', marginLeft: 6 }}
                transition={{
                  delay: 0.5,
                  duration: 0.44,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="relative z-10 flex items-center overflow-hidden py-1 pr-1"
              >
                <div className="flex items-center text-[2.35rem] font-extrabold uppercase leading-none tracking-wider sm:text-[2.85rem]">
                  {WORDMARK_LETTERS.map((letter, idx) => (
                    <motion.span
                      key={letter}
                      initial={{ opacity: 0, x: -20, filter: 'blur(8px)' }}
                      animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                      transition={{
                        delay: 0.55 + idx * 0.08,
                        duration: 0.26,
                        ease: 'easeOut',
                      }}
                      style={{
                        backgroundSize: '500% 100%',
                        backgroundPosition: `${idx * 25}% 0%`,
                      }}
                      className="inline-block bg-[linear-gradient(90deg,#00A8FF_0%,#00C2FF_38%,#FF7A00_52%,#FF5500_100%)] bg-clip-text text-transparent will-change-transform"
                    >
                      {letter}
                    </motion.span>
                  ))}
                </div>
              </motion.div>
            </motion.div>

            {/* 1.0s - 1.8s: Linija koja se širi + čitljiv podnaslov u pauzi za čitanje */}
            <motion.span
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ delay: 1.0, duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              className="mt-4 h-[2px] w-48 origin-center rounded-full bg-[linear-gradient(90deg,#00A8FF_0%,#00C2FF_38%,#FF7A00_52%,#FF5500_100%)] shadow-[0_0_12px_rgba(0,194,255,0.4)]"
            />
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.08, duration: 0.32, ease: 'easeOut' }}
              className="mt-3 text-center text-xs font-medium tracking-[0.14em] text-white/70 sm:text-[13px]"
            >
              Direktno zakazivanje svirki • Bez provizije
            </motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
