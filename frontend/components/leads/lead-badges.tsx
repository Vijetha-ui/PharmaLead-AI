import { cn } from '@/lib/utils'
import type { LeadStatus, Priority } from '@/lib/mock-data'

const priorityStyles: Record<Priority, string> = {
  Critical: 'bg-danger-soft text-destructive ring-destructive/20',
  High: 'bg-warning-soft text-warning ring-warning/25',
  Medium: 'bg-indigo-soft text-primary ring-primary/20',
  Low: 'bg-muted text-muted-foreground ring-border',
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
        priorityStyles[priority],
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {priority}
    </span>
  )
}

const statusStyles: Record<LeadStatus, string> = {
  New: 'bg-indigo-soft text-primary',
  Qualified: 'bg-teal-soft text-teal',
  Contacted: 'bg-secondary text-secondary-foreground',
  Proposal: 'bg-indigo-soft text-accent-foreground',
  Negotiation: 'bg-warning-soft text-warning',
  Stalled: 'bg-danger-soft text-destructive',
  Won: 'bg-success-soft text-success',
}

export function StatusBadge({ status }: { status: LeadStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        statusStyles[status],
      )}
    >
      {status}
    </span>
  )
}

export function AiScore({ score }: { score: number }) {
  const tone = score >= 85 ? 'bg-teal' : score >= 70 ? 'bg-primary' : score >= 55 ? 'bg-warning' : 'bg-muted-foreground'
  return (
    <div className="flex items-center gap-2.5">
      <span className="w-7 font-mono text-sm font-semibold tabular-nums">{score}</span>
      <div
        className="h-1.5 w-16 overflow-hidden rounded-full bg-muted"
        role="meter"
        aria-valuenow={score}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="AI score"
      >
        <div className={cn('h-full rounded-full', tone)} style={{ width: `${score}%` }} />
      </div>
    </div>
  )
}
