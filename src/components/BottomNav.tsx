import { Compass, MessageSquare, Mic2, User } from 'lucide-react'
import { motion } from 'motion/react'
import type { Route } from '../lib/router'

type TabId = 'explore' | 'inquiries' | 'profile'

interface BottomNavProps {
  route: Route
  onSelect: (tab: TabId) => void
  inquiriesBadgeCount?: number
}

const TABS: { id: TabId; label: string; icon: typeof Compass }[] = [
  { id: 'explore', label: 'Istraži', icon: Compass },
  { id: 'inquiries', label: 'Upiti', icon: MessageSquare },
  { id: 'profile', label: 'Profil', icon: User },
]

const SPRING_TRANSITION = { type: 'spring' as const, stiffness: 400, damping: 30 }

function formatBadgeCount(count: number): string {
  return count > 9 ? '9+' : String(count)
}

export function DesktopHeader({ route, onSelect, inquiriesBadgeCount = 0 }: BottomNavProps) {
  const activeTab: TabId = route.name === 'performer' ? 'explore' : route.name

  return (
    <header className="sticky top-0 z-40 hidden border-b border-white/[0.08] bg-[#070A10]/80 shadow-[inset_0_-1px_0_0_rgba(255,255,255,0.04)] backdrop-blur-xl md:block">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => onSelect('explore')}
          className="flex items-center gap-2.5 text-left transition hover:opacity-90"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 text-slate-950 shadow-lg shadow-cyan-500/20">
            <Mic2 className="h-5 w-5" />
          </span>
          <span className="text-lg font-bold tracking-tight text-white">Svirka</span>
        </motion.button>

        <nav aria-label="Glavna navigacija" className="flex items-center gap-1.5">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id
            const showBadge = id === 'inquiries' && inquiriesBadgeCount > 0
            return (
              <motion.button
                key={id}
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => onSelect(id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                  active ? 'text-cyan-300' : 'text-white/60 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="desktop-nav-active-pill"
                    transition={SPRING_TRANSITION}
                    className="absolute inset-0 rounded-xl border border-cyan-500/40 bg-cyan-500/12 shadow-[inset_0_1px_0_0_rgba(34,211,238,0.2)]"
                  />
                )}
                <Icon className={`relative z-10 h-4 w-4 ${active ? 'text-cyan-400' : ''}`} />
                <span className="relative z-10">{label}</span>
                {showBadge && (
                  <span className="relative z-10 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow-sm shadow-rose-500/40 tabular-nums">
                    {formatBadgeCount(inquiriesBadgeCount)}
                  </span>
                )}
              </motion.button>
            )
          })}
        </nav>
      </div>
    </header>
  )
}

export default function BottomNav({ route, onSelect, inquiriesBadgeCount = 0 }: BottomNavProps) {
  const activeTab: TabId = route.name === 'performer' ? 'explore' : route.name

  return (
    <nav
      aria-label="Mobilna navigacija"
      className="fixed bottom-0 left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 border-t border-white/[0.08] bg-[#070A10]/80 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] backdrop-blur-xl md:hidden"
    >
      <div className="grid h-16 grid-cols-3 px-2">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id
          const showBadge = id === 'inquiries' && inquiriesBadgeCount > 0
          return (
            <motion.button
              key={id}
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => onSelect(id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${
                active ? 'text-cyan-300' : 'text-white/50 hover:text-white/80'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="bottom-nav-active-pill"
                  transition={SPRING_TRANSITION}
                  className="absolute inset-x-3 inset-y-1.5 rounded-2xl border border-cyan-500/35 bg-cyan-500/15 shadow-[inset_0_1px_0_0_rgba(34,211,238,0.18)]"
                />
              )}
              {active && (
                <motion.span
                  layoutId="bottom-nav-top-bar"
                  transition={SPRING_TRANSITION}
                  className="absolute top-0 h-0.5 w-10 rounded-full bg-gradient-to-r from-cyan-400 to-blue-600"
                />
              )}
              <span className="relative z-10">
                <Icon className={`h-5 w-5 ${active ? 'text-cyan-400' : ''}`} />
                {showBadge && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white shadow-sm shadow-rose-500/50 ring-2 ring-[#070A10] tabular-nums">
                    {formatBadgeCount(inquiriesBadgeCount)}
                  </span>
                )}
              </span>
              <span className="relative z-10">{label}</span>
            </motion.button>
          )
        })}
      </div>
    </nav>
  )
}
