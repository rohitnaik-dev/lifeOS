'use client'

interface ChartTooltipProps {
  active?: boolean
  payload?: Array<{
    name?: string
    value?: number
    color?: string
    payload?: { name?: string; color?: string; pct?: number }
  }>
  valueFormatter?: (value: number, name: string, payload?: { pct?: number }) => string
}

export function ChartTooltip({ active, payload, valueFormatter }: ChartTooltipProps) {
  if (!active || !payload?.length) return null

  return (
    <div className="rounded-xl border border-accent/30 bg-bg-elevated px-3 py-2.5 shadow-2xl min-w-[8rem]">
      {payload.map((entry, i) => {
        const color = entry.color || entry.payload?.color || '#7c6af7'
        const name = entry.name || entry.payload?.name || 'Value'
        const value = entry.value ?? 0
        const display = valueFormatter
          ? valueFormatter(value, name, entry.payload)
          : String(value)

        return (
          <div key={i} className="flex items-center gap-2 text-sm leading-snug">
            <span
              className="w-2.5 h-2.5 rounded-full flex-shrink-0 ring-1 ring-border"
              style={{ backgroundColor: color }}
            />
            <span className="text-text-muted">{name}:</span>
            <span className="font-semibold text-text">{display}</span>
          </div>
        )
      })}
    </div>
  )
}
