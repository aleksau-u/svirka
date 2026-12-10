import { Download, Share, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { usePwaInstall } from '../hooks/usePwaInstall'

export default function PwaInstallBanner() {
  const { canPromptInstall, showIosHint, install, dismiss } = usePwaInstall()
  const visible = canPromptInstall || showIosHint

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="pwa-install-banner"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.22 }}
          className="px-4 pt-2.5 md:hidden"
        >
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-cyan-500/35 bg-[#0F141F]/95 px-3.5 py-2.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-cyan-500/35 bg-cyan-500/15 text-cyan-400">
                {showIosHint ? <Share className="h-4 w-4" /> : <Download className="h-4 w-4" />}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">
                  Instaliraj Svirku na telefon
                </p>
                <p className="truncate text-[11px] text-white/60">
                  {showIosHint
                    ? 'Dodirni Share → Add to Home Screen za brzi pristup'
                    : 'Otvaraj jednim dodirom kao nativnu aplikaciju'}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {canPromptInstall && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => void install()}
                  className="rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 px-3 py-1.5 text-xs font-semibold text-slate-950 shadow-md shadow-cyan-500/20 transition hover:brightness-110"
                >
                  Instaliraj
                </motion.button>
              )}
              <button
                type="button"
                onClick={dismiss}
                aria-label="Zatvori obavještenje za instalaciju"
                className="flex h-7 w-7 items-center justify-center rounded-full text-white/50 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
