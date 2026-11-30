'use client'

import { useState } from 'react'
import { Bell, Settings2, Sparkles, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { Notification } from '@/lib/mock-data'

const typeIcon = {
  lead: { icon: Bell, tone: 'bg-indigo-soft text-primary' },
  assignment: { icon: UserPlus, tone: 'bg-warning-soft text-warning' },
  ai: { icon: Sparkles, tone: 'bg-teal-soft text-teal' },
  system: { icon: Settings2, tone: 'bg-muted text-muted-foreground' },
}

export function NotificationList({ initial }: { initial: Notification[] }) {
  const [items, setItems] = useState(initial)
  const unread = items.filter((n) => n.unread).length

  return (
    <section className="rounded-xl border border-border bg-card">
      <header className="flex items-center justify-between border-b border-border px-5 py-4">
        <p className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{unread}</span> unread
        </p>
        <Button
          variant="outline"
          size="sm"
          disabled={unread === 0}
          onClick={() => setItems((prev) => prev.map((n) => ({ ...n, unread: false })))}
        >
          Mark all as read
        </Button>
      </header>
      <ul>
        {items.map((n) => {
          const { icon: Icon, tone } = typeIcon[n.type]
          return (
            <li key={n.id} className="border-b border-border last:border-0">
              <button
                type="button"
                onClick={() =>
                  setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, unread: false } : x)))
                }
                className={cn(
                  'flex w-full items-start gap-4 px-5 py-4 text-left transition-colors hover:bg-muted/40',
                  n.unread && 'bg-indigo-soft/40',
                )}
              >
                <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', tone)}>
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    {n.title}
                    {n.unread && <span className="size-2 rounded-full bg-primary" aria-label="Unread" />}
                  </span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">{n.description}</span>
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">{n.time}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
