import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import BrandMark from './BrandMark'

const INTRO_STORAGE_KEY = 'svirka:introSeen'
// 0.0-0.5s logo spin, 0.5-1.1s ispisivanje "virka", 1.1-1.8s pauza (~0.7s), 1.8-2.2s izlaz
const INTRO_DURATION_MS = 1800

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
          {/* Kružni cijan + zlatno-narandžasti glow iza logotipa */}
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

          {/* Blagi pulsirajući sjaj u pauzi za čitanje (1.1s - 1.8s) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.75 }}
            animate={{ opacity: [0, 0.6, 0.25, 0.42], scale: [0.75, 1.18, 1.08, 1.14] }}
            transition={{ delay: 1.05, duration: 0.75, ease: 'easeInOut' }}
            className="pointer-events-none absolute h-28 w-80 rounded-full bg-gradient-to-r from-cyan-400/35 via-sky-300/20 to-amber-400/35 blur-2xl"
          />

          <div className="relative flex flex-col items-center">
            {/* Spojeni [S] virka znak */}
            <motion.div
              animate={{
                filter: [
                  'drop-shadow(0 0 18px rgba(34,211,238,0.24))',
                  'drop-shadow(0 0 26px rgba(251,191,36,0.38))',
                  'drop-shadow(0 0 32px rgba(34,211,238,0.42))',
                  'drop-shadow(0 0 22px rgba(251,191,36,0.28))',
                ],
              }}
              transition={{ duration: 1.75, times: [0, 0.3, 0.68, 1], ease: 'easeInOut' }}
              className="relative flex items-center justify-center"
            >
              {/* 0.0s - 0.5s: Meka BrandMark "S" ikona u centru uz 360° rotaciju i scale-up */}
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
                <BrandMark
                  showGlow
                  className="h-14 w-14 sm:h-16 sm:w-16"
                  glowClassName="-inset-2 opacity-30 blur-lg"
                />
              </motion.div>

              {/* 0.5s - 1.1s: Riječ "virka" se tečno ispisuje s lijeva nadesno (clipPath) */}
              <motion.div
                initial={{ width: 0, marginLeft: 0 }}
                animate={{ width: 'auto', marginLeft: 4 }}
                transition={{
                  delay: 0.5,
                  duration: 0.46,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="relative z-10 flex items-center overflow-hidden"
              >
                <motion.span
                  initial={{ clipPath: 'inset(0 100% 0 0)', opacity: 0.85 }}
                  animate={{ clipPath: 'inset(0 0% 0 0)', opacity: 1 }}
                  transition={{
                    clipPath: { delay: 0.52, duration: 0.6, ease: [0.22, 1, 0.36, 1] },
                    opacity: { delay: 0.52, duration: 0.2, ease: 'easeOut' },
                  }}
                  className="-mt-1 inline-block whitespace-nowrap py-2 pr-2 font-['Pacifico',cursive] text-[2.85rem] font-normal leading-none tracking-normal bg-[linear-gradient(135deg,#EA580C_0%,#F97316_28%,#94A3B8_50%,#0284C7_72%,#38BDF8_100%)] bg-clip-text text-transparent sm:text-[3.35rem]"
                >
                  virka
                </motion.span>
              </motion.div>
            </motion.div>

            {/* Linija koja se širi + čitljiv podnaslov u pauzi za čitanje (~0.7s) */}
            <motion.span
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ delay: 1.02, duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              className="mt-2 h-[2px] w-48 origin-center rounded-full bg-[linear-gradient(90deg,#FB923C_0%,#FED7AA_48%,#38BDF8_100%)] shadow-[0_0_12px_rgba(125,211,252,0.35)]"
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
