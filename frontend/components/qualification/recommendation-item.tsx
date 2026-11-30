import { CalendarClock, Check, FileText, Presentation, Rocket, ScrollText } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Recommendation, RecommendationKind } from '@/lib/qualification'

export const recommendationIcons: Record<RecommendationKind, { icon: React.ComponentType<{ className?: string }>; tone: string }> = {
  escalate: { icon: Rocket, tone: 'bg-danger-soft text-destructive' },
  demo: { icon: Presentation, tone: 'bg-indigo-soft text-primary' },
  'follow-up': { icon: CalendarClock, tone: 'bg-warning-soft text-warning' },
  information: { icon: FileText, tone: 'bg-teal-soft text-teal' },
  formulary: { icon: ScrollText, tone: 'bg-indigo-soft text-primary' },
}

const urgencyStyles: Record<Recommendation['urgency'], string> = {
  Today: 'text-destructive',
  'This week': 'text-warning',
  'This month': 'text-muted-foreground',
}

export function RecommendationItem({
  rec,
  done,
  onToggle,
  context,
}: {
  rec: Recommendation
  done: boolean
  onToggle: () => void
  context?: React.ReactNode
}) {
  const { icon: Icon, tone } = recommendationIcons[rec.kind]
  return (
    <div className={cn('flex gap-3 rounded-lg border border-border p-3.5 transition-opacity', done && 'opacity-60')}>
      <div className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg', tone)}>
        <Icon className="size-4" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <p className={cn('text-sm font-medium', done && 'line-through')}>{rec.title}</p>
          <span className={cn('text-xs font-medium', urgencyStyles[rec.urgency])}>{rec.urgency}</span>
        </div>
        {context}
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{rec.detail}</p>
      </div>
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={done}
        className={cn(
          'inline-flex h-8 shrink-0 items-center gap-1.5 self-start rounded-md border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
          done ? 'border-success/30 bg-success-soft text-success' : 'border-border hover:bg-muted',
        )}
      >
        <Check className="size-3.5" aria-hidden="true" />
        {done ? 'Done' : 'Mark done'}
      </button>
    </div>
  )
}
