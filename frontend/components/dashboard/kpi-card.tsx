import {
  ArrowDownRight,
  ArrowUpRight,
  BadgeCheck,
  BrainCircuit,
  Flame,
  Gauge,
  Sparkles,
  TrendingUp,
  UserPlus,
  UserX,
  Users,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Kpi } from '@/lib/mock-data'

const icons = {
  users: Users,
  'badge-check': BadgeCheck,
  flame: Flame,
  'user-plus': UserPlus,
  'trending-up': TrendingUp,
  sparkles: Sparkles,
  'user-x': UserX,
  brain: BrainCircuit,
  gauge: Gauge,
}

const tones: Record<Kpi['tone'], string> = {
  indigo: 'bg-indigo-soft text-primary',
  teal: 'bg-teal-soft text-teal',
  danger: 'bg-danger-soft text-destructive',
  warning: 'bg-warning-soft text-warning',
  success: 'bg-success-soft text-success',
}

export function KpiCard({ kpi }: { kpi: Kpi }) {
  const Icon = icons[kpi.icon]
  const isUp = kpi.delta >= 0
  const isGood = kpi.invertDelta ? !isUp : isUp
  const DeltaIcon = isUp ? ArrowUpRight : ArrowDownRight

  return (
    <article className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_0_rgb(16_24_40/0.04)] transition-shadow hover:shadow-md">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-muted-foreground">{kpi.label}</h3>
        <div className={cn('flex size-9 items-center justify-center rounded-lg', tones[kpi.tone])}>
          <Icon className="size-[18px]" aria-hidden="true" />
        </div>
      </div>
      <div>
        <p className="font-mono text-[28px] font-semibold leading-none tracking-tight tabular-nums">
          {kpi.value}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span
            className={cn(
              'inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-semibold',
              isGood ? 'bg-success-soft text-success' : 'bg-danger-soft text-destructive',
            )}
          >
            <DeltaIcon className="size-3.5" aria-hidden="true" />
            {Math.abs(kpi.delta)}%
            <span className="sr-only">{isUp ? 'increase' : 'decrease'}</span>
          </span>
          <span className="text-muted-foreground">{kpi.deltaLabel}</span>
        </div>
      </div>
    </article>
  )
}

export function KpiGrid({ items }: { items: Kpi[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {items.map((kpi) => (
        <KpiCard key={kpi.id} kpi={kpi} />
      ))}
    </div>
  )
}
