import { motion } from 'motion/react'

interface AnimatedCheckmarkProps {
  size?: number
  className?: string
  tone?: 'emerald' | 'cyan'
}

export default function AnimatedCheckmark({
  size = 64,
  className = '',
  tone = 'emerald',
}: AnimatedCheckmarkProps) {
  const ringClass =
    tone === 'cyan'
      ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-300 shadow-lg shadow-cyan-500/20'
      : 'border-emerald-500/35 bg-emerald-500/15 text-emerald-400 shadow-lg shadow-emerald-500/20'

  return (
    <motion.div
      initial={{ scale: 0.55, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 360, damping: 20 }}
      style={{ width: size, height: size }}
      className={`mx-auto flex items-center justify-center rounded-full border ${ringClass} ${className}`}
    >
      <svg
        width={Math.round(size * 0.56)}
        height={Math.round(size * 0.56)}
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
      >
        <motion.circle
          cx="18"
          cy="18"
          r="15.5"
          stroke="currentColor"
          strokeOpacity="0.35"
          strokeWidth="2"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.42, ease: 'easeOut' }}
        />
        <motion.path
          d="M11 18.5L15.8 23.2L25.5 13.2"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{
            pathLength: { delay: 0.16, type: 'spring', stiffness: 260, damping: 22 },
            opacity: { delay: 0.14, duration: 0.12 },
          }}
        />
      </svg>
    </motion.div>
  )
}
