'use client'

import { useState } from 'react'
import { AlertTriangle, Check, Gem, PauseCircle, Sparkles, Target } from 'lucide-react'
import { cn } from '@/lib/utils'
import { insights, type InsightCategory } from '@/lib/mock-data'

const categories: {
  value: InsightCategory
  label: string
  icon: React.ComponentType<{ className?: string }>
  tone: string
}[] = [
  { value: 'high-value', label: 'High-value', icon: Gem, tone: 'bg-teal-soft text-teal' },
  { value: 'attention', label: 'Needs attention', icon: AlertTriangle, tone: 'bg-danger-soft text-destructive' },
  { value: 'stalled', label: 'Stalled', icon: PauseCircle, tone: 'bg-warning-soft text-warning' },
  { value: 'actions', label: 'Next actions', icon: Target, tone: 'bg-indigo-soft text-primary' },
]

export function AiInsights() {
  const [category, setCategory] = useState<InsightCategory>('high-value')
  const [completed, setCompleted] = useState<Set<string>>(new Set())
  const active = categories.find((c) => c.value === category)!
  const items = insights.filter((i) => i.category === category)

  const toggle = (id: string) =>
    setCompleted((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <section className="flex flex-col rounded-xl border border-border bg-card shadow-[0_1px_2px_0_rgb(16_24_40/0.04)]">
      <header className="flex items-center gap-3 px-5 pt-5">
        <div className="flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-teal text-white">
          <Sparkles className="size-[18px]" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-[15px] font-semibold">AI Insights</h2>
          <p className="text-sm text-muted-foreground">Updated 4 minutes ago</p>
        </div>
      </header>

      <div role="tablist" aria-label="Insight categories" className="mt-4 grid grid-cols-2 gap-2 px-5">
        {categories.map((c) => {
          const Icon = c.icon
          const count = insights.filter((i) => i.category === c.value).length
          const selected = c.value === category
          return (
            <button
              key={c.value}
              type="button"
              role="tab"
              id={`tab-${c.value}`}
              aria-selected={selected}
              aria-controls="insights-panel"
              onClick={() => setCategory(c.value)}
              className={cn(
                'flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
                selected ? 'border-primary/40 bg-indigo-soft text-foreground' : 'border-border text-muted-foreground hover:bg-muted/60',
              )}
            >
              <span className={cn('flex size-6 items-center justify-center rounded-md', c.tone)}>
                <Icon className="size-3.5" aria-hidden="true" />
              </span>
              <span className="flex-1 truncate">{c.label}</span>
              <span className="font-mono tabular-nums">{count}</span>
            </button>
          )
        })}
      </div>

      <ul id="insights-panel" role="tabpanel" aria-labelledby={`tab-${category}`} className="flex flex-col gap-3 p-5">
        {items.map((item) => {
          const done = completed.has(item.id)
          const isAction = item.category === 'actions'
          return (
            <li
              key={item.id}
              className={cn(
                'rounded-lg border border-border p-3.5 transition-opacity',
                done && 'opacity-55',
              )}
            >
              <div className="flex items-start gap-3">
                {isAction ? (
                  <button
                    type="button"
                    onClick={() => toggle(item.id)}
                    aria-pressed={done}
                    aria-label={done ? `Mark "${item.title}" as not done` : `Mark "${item.title}" as done`}
                    className={cn(
                      'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors',
                      done ? 'border-teal bg-teal text-white' : 'border-input hover:border-primary',
                    )}
                  >
                    {done && <Check className="size-3.5" aria-hidden="true" />}
                  </button>
                ) : (
                  <span className={cn('mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md', active.tone)}>
                    <active.icon className="size-3" aria-hidden="true" />
                  </span>
                )}
                <div className="min-w-0">
                  <p className={cn('text-sm font-medium leading-snug', done && 'line-through')}>{item.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.detail}</p>
                  <p className="mt-2 font-mono text-xs text-muted-foreground">{item.meta}</p>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
