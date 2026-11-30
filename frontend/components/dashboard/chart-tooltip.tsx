'use client'

interface TooltipEntry {
  name?: string | number
  value?: number | string
  color?: string
  payload?: { fill?: string; color?: string }
}

interface ChartTooltipProps {
  active?: boolean
  payload?: TooltipEntry[]
  label?: string | number
  valueSuffix?: string
}

export function ChartTooltip({ active, payload, label, valueSuffix = '' }: ChartTooltipProps) {
  if (!active || !payload?.length) return null
  return (
    <div className="min-w-36 rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-lg">
      {label !== undefined && <p className="mb-1.5 font-medium text-foreground">{label}</p>}
      <ul className="flex flex-col gap-1">
        {payload.map((entry) => (
          <li key={String(entry.name)} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span
                className="size-2 rounded-sm"
                style={{ background: entry.payload?.color ?? entry.color }}
                aria-hidden="true"
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold tabular-nums text-foreground">
              {typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}
              {valueSuffix}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
