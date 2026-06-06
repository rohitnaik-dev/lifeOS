import { cn } from '@/lib/utils'

interface ProgressRingProps {
  pct: number
  size?: number
  stroke?: number
  color?: string
  trackColor?: string
  className?: string
  children?: React.ReactNode
}

export function ProgressRing({
  pct,
  size = 56,
  stroke = 5,
  color = '#7c6af7',
  trackColor = 'currentColor',
  className,
  children,
}: ProgressRingProps) {
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const clamped = Math.min(Math.max(pct, 0), 100)
  const offset = circumference - (clamped / 100) * circumference

  return (
    <div className={cn('relative inline-flex items-center justify-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90 text-border/40">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={stroke}
          opacity={0.35}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500"
        />
      </svg>
      {children && (
        <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-text">
          {children}
        </div>
      )}
    </div>
  )
}
