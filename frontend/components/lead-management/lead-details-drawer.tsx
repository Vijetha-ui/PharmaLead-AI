'use client'

import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  Building2,
  Calendar,
  FileText,
  GitMerge,
  Mail,
  MapPin,
  MessageSquare,
  Package,
  Phone,
  PhoneCall,
  Radio,
  Sparkles,
  UserCheck,
  UserRound,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AiScore, PriorityBadge, StatusBadge } from '@/components/leads/lead-badges'
import { cn } from '@/lib/utils'
import type { DuplicateMatch } from '@/lib/lead-duplicates'
import { statuses, type ActivityType, type ManagedLead } from '@/lib/lead-management-data'
import type { LeadStatus } from '@/lib/mock-data'
import { Select } from './form-controls'

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

const activityIcons: Record<ActivityType, { icon: React.ComponentType<{ className?: string }>; tone: string }> = {
  created: { icon: FileText, tone: 'bg-muted text-muted-foreground' },
  email: { icon: Mail, tone: 'bg-indigo-soft text-primary' },
  call: { icon: PhoneCall, tone: 'bg-teal-soft text-teal' },
  meeting: { icon: Calendar, tone: 'bg-indigo-soft text-primary' },
  ai: { icon: Sparkles, tone: 'bg-teal-soft text-teal' },
  status: { icon: Radio, tone: 'bg-warning-soft text-warning' },
  assignment: { icon: UserCheck, tone: 'bg-success-soft text-success' },
}

function scoreBreakdown(lead: ManagedLead) {
  const s = lead.aiScore
  const clamp = (n: number) => Math.max(5, Math.min(99, Math.round(n)))
  return [
    { label: 'Clinical fit', value: clamp(s + 4) },
    { label: 'Engagement', value: clamp(lead.status === 'Stalled' ? s - 28 : s - 3) },
    { label: 'Account value', value: clamp(lead.potentialValue / 20_000) },
    { label: 'Buying timeline', value: clamp(['Proposal', 'Negotiation', 'Won'].includes(lead.status) ? s + 2 : s - 10) },
  ]
}

function chooseOriginalPair(current: ManagedLead, other: ManagedLead) {
  const currentIsNew = current.id.startsWith('LD-25')
  const otherIsNew = other.id.startsWith('LD-25')

  if (!currentIsNew && otherIsNew) return { primary: current, duplicate: other }
  if (currentIsNew && !otherIsNew) return { primary: other, duplicate: current }

  if (currentIsNew && otherIsNew) {
    const nA = Number(current.id.replace(/\D/g, ''))
    const nB = Number(other.id.replace(/\D/g, ''))
    if (Number.isFinite(nA) && Number.isFinite(nB) && nA !== nB) {
      return nA < nB
        ? { primary: current, duplicate: other }
        : { primary: other, duplicate: current }
    }
  }

  const tA = Date.parse(current.createdAt)
  const tB = Date.parse(other.createdAt)
  if (!Number.isNaN(tA) && !Number.isNaN(tB) && tA !== tB) {
    return tA <= tB
      ? { primary: current, duplicate: other }
      : { primary: other, duplicate: current }
  }

  return { primary: current, duplicate: other }
}

export function LeadDetailsDrawer({
  lead,
  onClose,
  onStatusChange,
  duplicateMatches = [],
  onMergeDuplicate,
}: {
  lead: ManagedLead | null
  onClose: () => void
  onStatusChange: (lead: ManagedLead, status: LeadStatus) => void
  duplicateMatches?: DuplicateMatch[]
  onMergeDuplicate?: (primaryId: string, duplicateId: string) => void
}) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const [confirmTargetId, setConfirmTargetId] = useState<string | null>(null)

  useEffect(() => {
    setConfirmTargetId(null)
    if (!lead) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lead?.id, onClose]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!lead) return null

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="lead-details-title">
      <div className="absolute inset-0 bg-sidebar/40 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-xl flex-col bg-card shadow-2xl animate-in slide-in-from-right duration-200">
        <header className="flex items-start justify-between gap-4 border-b border-border p-6">
          <div className="min-w-0">
            <p className="font-mono text-xs text-muted-foreground">
              {lead.id} · Created {lead.createdAt}
            </p>
            <h2 id="lead-details-title" className="mt-1 text-lg font-semibold">
              {lead.name}
            </h2>
            <p className="text-sm text-muted-foreground">
              {lead.title} · {lead.organization}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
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

        <div className="flex-1 overflow-y-auto">
          {duplicateMatches.length > 0 && (
            <section className="border-b border-border bg-warning-soft/70 p-4 px-6" aria-label="Duplicate lead warning">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-semibold text-foreground">
                    {duplicateMatches.length} potential duplicate{duplicateMatches.length > 1 ? 's' : ''} found
                  </p>
                  <div className="mt-2 flex flex-col gap-2">
                    {duplicateMatches.map((match) => {
                      const { primary, duplicate } = chooseOriginalPair(lead, match.lead)
                      const isConfirming = confirmTargetId === match.lead.id
                      return (
                        <div key={match.lead.id} className="rounded-lg border border-border bg-card p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-medium text-foreground">
                              <span className="font-mono text-xs text-muted-foreground">{match.lead.id}</span> · {match.lead.name}
                            </p>
                            <span className="font-mono text-xs text-muted-foreground">
                              Score {match.lead.aiScore} · {match.lead.status}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {match.lead.organization} · {match.reasons.join(' · ')}
                          </p>
                          {onMergeDuplicate && (
                            <div className="mt-2.5">
                              {isConfirming ? (
                                <div className="flex flex-col gap-2 rounded-md bg-muted/60 p-2.5 text-xs">
                                  <p className="text-foreground">
                                    Confirm merge: <span className="font-mono font-semibold">{primary.id}</span> will be retained as the primary record (highest score {Math.max(primary.aiScore, duplicate.aiScore)}, complete details, and merged history). <span className="font-mono">{duplicate.id}</span> will be consolidated into it.
                                  </p>
                                  <div className="flex gap-2">
                                    <Button
                                      size="xs"
                                      onClick={() => {
                                        onMergeDuplicate(primary.id, duplicate.id)
                                        setConfirmTargetId(null)
                                      }}
                                    >
                                      Confirm Merge
                                    </Button>
                                    <Button
                                      size="xs"
                                      variant="outline"
                                      onClick={() => setConfirmTargetId(null)}
                                    >
                                      Cancel
                                    </Button>
                                  </div>
                                </div>
                              ) : (
                                <Button
                                  size="xs"
                                  variant="outline"
                                  onClick={() => setConfirmTargetId(match.lead.id)}
                                >
                                  <GitMerge aria-hidden="true" />
                                  Merge with {match.lead.id}
                                </Button>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </section>
          )}
          <section className="border-b border-border p-6" aria-labelledby="score-heading">
            <div className="rounded-xl bg-gradient-to-br from-indigo-soft to-teal-soft p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 id="score-heading" className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    AI Lead Score
                  </h3>
                  <p className="mt-1 font-mono text-3xl font-semibold tabular-nums">
                    {lead.aiScore}
                    <span className="text-base text-muted-foreground">/100</span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Potential annual value</p>
                  <p className="mt-1 font-mono text-lg font-semibold">{currency.format(lead.potentialValue)}</p>
                </div>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3">
                {scoreBreakdown(lead).map((item) => (
                  <div key={item.label}>
                    <dt className="mb-1 text-xs text-muted-foreground">{item.label}</dt>
                    <dd>
                      <AiScore score={item.value} />
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-6 border-b border-border p-6 sm:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold">Contact information</h3>
              <dl className="mt-3 flex flex-col gap-3 text-sm">
                <Detail icon={UserRound} label="Contact" value={lead.name} />
                <Detail
                  icon={Mail}
                  label="Email"
                  value={
                    <a href={`mailto:${lead.email}`} className="text-primary hover:underline">
                      {lead.email}
                    </a>
                  }
                />
                <Detail
                  icon={Phone}
                  label="Phone"
                  value={
                    <a href={`tel:${lead.phone.replace(/[^\d+]/g, '')}`} className="hover:underline">
                      {lead.phone}
                    </a>
                  }
                />
              </dl>
            </div>
            <div>
              <h3 className="text-sm font-semibold">Organization details</h3>
              <dl className="mt-3 flex flex-col gap-3 text-sm">
                <Detail icon={Building2} label={lead.organizationType} value={lead.organization} />
                <Detail icon={MapPin} label={`${lead.territory} territory`} value={lead.location} />
                <Detail icon={UserCheck} label="Account owner" value={lead.owner ?? 'Unassigned'} />
              </dl>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-6 border-b border-border p-6 sm:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold">Product interest</h3>
              <div className="mt-3 flex items-center gap-3 rounded-lg border border-border p-3">
                <span className="flex size-9 items-center justify-center rounded-lg bg-teal-soft text-teal">
                  <Package className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-medium">{lead.productInterest}</p>
                  <p className="text-xs text-muted-foreground">Source: {lead.source}</p>
                </div>
              </div>
            </div>
            <div>
              <label htmlFor="lead-status" className="text-sm font-semibold">
                Lead status
              </label>
              <div className="mt-3">
                <Select
                  id="lead-status"
                  value={lead.status}
                  options={statuses}
                  onChange={(e) => onStatusChange(lead, e.target.value as LeadStatus)}
                />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Last activity {lead.lastActivity}</p>
            </div>
          </section>

          <section className="p-6" aria-labelledby="activity-heading">
            <h3 id="activity-heading" className="flex items-center gap-1.5 text-sm font-semibold">
              <MessageSquare className="size-4 text-muted-foreground" aria-hidden="true" />
              Activity history
            </h3>
            <ol className="mt-4 flex flex-col">
              {lead.activities.map((activity, index) => {
                const { icon: Icon, tone } = activityIcons[activity.type]
                const isLast = index === lead.activities.length - 1
                return (
                  <li key={activity.id} className="relative flex gap-3 pb-5 last:pb-0">
                    {!isLast && <span className="absolute top-8 bottom-0 left-4 w-px bg-border" aria-hidden="true" />}
                    <span className={cn('relative flex size-8 shrink-0 items-center justify-center rounded-full', tone)}>
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 pt-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <p className="text-sm font-medium">{activity.title}</p>
                        <time className="text-xs text-muted-foreground">{activity.time}</time>
                      </div>
                      <p className="mt-0.5 text-sm text-muted-foreground">{activity.detail}</p>
                      <p className="mt-1 text-xs text-muted-foreground">by {activity.actor}</p>
                    </div>
                  </li>
                )
              })}
            </ol>
          </section>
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
  value: React.ReactNode
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="truncate font-medium">{value}</dd>
      </div>
    </div>
  )
}
