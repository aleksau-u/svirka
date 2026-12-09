import { motion } from 'motion/react'

interface AudioEqualizerProps {
  className?: string
  size?: 'sm' | 'md'
}

const BARS = [
  { keyframes: [0.35, 1, 0.45, 0.85, 0.35], duration: 1.05, delay: 0 },
  { keyframes: [0.95, 0.4, 1, 0.5, 0.95], duration: 0.9, delay: 0.18 },
  { keyframes: [0.5, 0.88, 0.3, 0.95, 0.5], duration: 1.15, delay: 0.32 },
]

export default function AudioEqualizer({ className = '', size = 'sm' }: AudioEqualizerProps) {
  const heightClass = size === 'md' ? 'h-4' : 'h-3'
  const barWidthClass = size === 'md' ? 'w-[3px]' : 'w-[2.5px]'

  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-end gap-[2.5px] ${heightClass} ${className}`}
    >
      {BARS.map((bar, idx) => (
        <motion.span
          key={idx}
          className={`${barWidthClass} h-full origin-bottom rounded-full bg-gradient-to-t from-orange-500 to-amber-300 shadow-[0_0_6px_rgba(251,191,36,0.55)]`}
          animate={{ scaleY: bar.keyframes }}
          transition={{
            duration: bar.duration,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: bar.delay,
          }}
        />
      ))}
    </span>
  )
}
