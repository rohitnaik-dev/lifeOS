import { cn, formatCurrency } from '@/lib/utils'

interface BudgetBarProps {
  label: string
  icon?: string
  spent: number
  limit: number
  status: 'ok' | 'warning' | 'over'
  className?: string
}

export function BudgetBar({ label, icon, spent, limit, status, className }: BudgetBarProps) {
  const pct = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0
  const remaining = limit - spent

  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="flex items-center gap-1.5 min-w-0">
          {icon && <span>{icon}</span>}
          <span className="font-medium truncate">{label}</span>
        </span>
        <span className={cn(
          'text-xs font-semibold flex-shrink-0',
          status === 'over' ? 'text-danger' : status === 'warning' ? 'text-warning' : 'text-text-muted'
        )}>
          {remaining >= 0 ? `${formatCurrency(remaining)} left` : `${formatCurrency(Math.abs(remaining))} over`}
        </span>
      </div>
      <div className="h-2 rounded-full bg-surface overflow-hidden">
        <div
          className={cn(
            'h-full rounded-full transition-all duration-500',
            status === 'over' ? 'bg-danger' : status === 'warning' ? 'bg-warning' : 'bg-accent'
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-[10px] text-text-dim">
        {formatCurrency(spent)} of {formatCurrency(limit)}
        {status === 'warning' && ' · 80% used'}
        {status === 'over' && ' · over budget'}
      </p>
    </div>
  )
}
