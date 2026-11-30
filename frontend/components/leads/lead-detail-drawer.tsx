'use client'

import { useEffect, useRef } from 'react'
import { Building2, Clock, MapPin, Package, Sparkles, UserRound, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AiScore, PriorityBadge, StatusBadge } from './lead-badges'
import type { Lead } from '@/lib/mock-data'

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

export function LeadDetailDrawer({ lead, onClose }: { lead: Lead | null; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!lead) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lead, onClose])

  if (!lead) return null

  const signals = [
    `${lead.organization} engagement increased over the last 30 days`,
    `Strong fit for ${lead.productInterest} based on patient population`,
    lead.status === 'Stalled'
      ? 'No recorded activity recently — re-engagement recommended'
      : 'Decision-maker identified within buying committee',
  ]

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="lead-drawer-title">
      <div className="absolute inset-0 bg-sidebar/40 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-card shadow-2xl animate-in slide-in-from-right duration-200">
        <header className="flex items-start justify-between gap-4 border-b border-border p-6">
          <div>
            <p className="font-mono text-xs text-muted-foreground">{lead.id}</p>
            <h2 id="lead-drawer-title" className="mt-1 text-lg font-semibold">
              {lead.name}
            </h2>
            <p className="text-sm text-muted-foreground">{lead.title}</p>
            <div className="mt-3 flex gap-2">
              <PriorityBadge priority={lead.priority} />
              <StatusBadge status={lead.status} />
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Close lead details"
          >
            <X className="size-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="rounded-xl bg-gradient-to-br from-indigo-soft to-teal-soft p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">AI Lead Score</p>
            <div className="mt-2">
              <AiScore score={lead.aiScore} />
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              Potential annual value{' '}
              <span className="font-mono font-semibold text-foreground">{currency.format(lead.potentialValue)}</span>
            </p>
          </div>

          <dl className="mt-6 grid grid-cols-1 gap-4 text-sm">
            <Detail icon={Building2} label="Organization" value={lead.organization} />
            <Detail icon={Package} label="Product interest" value={lead.productInterest} />
            <Detail icon={MapPin} label="Territory" value={lead.territory} />
            <Detail icon={UserRound} label="Owner" value={lead.owner ?? 'Unassigned'} />
            <Detail icon={Clock} label="Last activity" value={lead.lastActivity} />
          </dl>

          <div className="mt-6">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold">
              <Sparkles className="size-4 text-teal" aria-hidden="true" />
              Qualification signals
            </h3>
            <ul className="mt-3 flex flex-col gap-2">
              {signals.map((signal) => (
                <li key={signal} className="rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground">
                  {signal}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <footer className="flex gap-2 border-t border-border p-4">
          <Button variant="outline" className="flex-1" onClick={onClose}>
            Close
          </Button>
          <Button className="flex-1">{lead.owner ? 'Open in Copilot' : 'Assign representative'}</Button>
        </footer>
      </aside>
    </div>
  )
}

function Detail({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <Icon className="size-4" />
      </span>
      <div>
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="font-medium">{value}</dd>
      </div>
    </div>
  )
}
