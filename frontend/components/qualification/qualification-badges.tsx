import { cn } from '@/lib/utils'
import type { EngagementLevel, PotentialTier, PurchaseIntent } from '@/lib/qualification'

const tierStyles: Record<PotentialTier, string> = {
  High: 'bg-teal-soft text-teal ring-teal/25',
  Medium: 'bg-indigo-soft text-primary ring-primary/20',
  Low: 'bg-muted text-muted-foreground ring-border',
}

export function TierBadge({ tier, className }: { tier: PotentialTier; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
        tierStyles[tier],
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {tier}
    </span>
  )
}

const levelBars: Record<EngagementLevel | PurchaseIntent, number> = {
  'Very High': 4,
  Strong: 4,
  High: 3,
  Moderate: 2,
  Exploring: 2,
  Low: 1,
  Weak: 1,
}

export function LevelIndicator({ level }: { level: EngagementLevel | PurchaseIntent }) {
  const filled = levelBars[level]
  const tone = filled >= 4 ? 'bg-teal' : filled === 3 ? 'bg-primary' : filled === 2 ? 'bg-warning' : 'bg-muted-foreground/60'
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span className="flex items-end gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4].map((bar) => (
          <span
            key={bar}
            className={cn('w-1 rounded-sm', bar <= filled ? tone : 'bg-muted')}
            style={{ height: 4 + bar * 3 }}
          />
        ))}
      </span>
      <span className="text-sm text-foreground">{level}</span>
    </span>
  )
}

export function ScoreDelta({ score, previous }: { score: number; previous: number | null }) {
  if (previous === null || previous === score) return null
  const up = score > previous
  return (
    <span
      className={cn(
        'rounded px-1 py-0.5 font-mono text-[11px] font-semibold tabular-nums',
        up ? 'bg-success-soft text-success' : 'bg-danger-soft text-destructive',
      )}
    >
      {up ? '+' : ''}
      {score - previous}
      <span className="sr-only"> points since last analysis</span>
    </span>
  )
}
