'use client'

import { useEffect, useRef } from 'react'
import { CircleAlert, CircleCheck, CircleMinus, RefreshCw, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { recommendationsFor, tierColors, type FactorResult, type QualifiedLead } from '@/lib/qualification'
import { LevelIndicator, ScoreDelta, TierBadge } from './qualification-badges'
import { RecommendationItem } from './recommendation-item'

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' })

function ScoreRing({ score, color }: { score: number; color: string }) {
  const r = 42
  const c = 2 * Math.PI * r
  return (
    <div className="relative size-28 shrink-0">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--muted)" strokeWidth="8" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-3xl font-semibold tabular-nums">{score}</span>
        <span className="text-[11px] text-muted-foreground">of 100</span>
      </div>
    </div>
  )
}

const sentimentIcon = {
  positive: { icon: CircleCheck, tone: 'text-teal' },
  neutral: { icon: CircleMinus, tone: 'text-warning' },
  negative: { icon: CircleAlert, tone: 'text-destructive' },
}

function FactorRow({ factor }: { factor: FactorResult }) {
  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5">
      <div className="flex items-center gap-2 text-sm">
        <span className="size-2.5 rounded-sm" style={{ background: factor.color }} aria-hidden="true" />
        <span className="font-medium">{factor.label}</span>
        <span className="text-xs text-muted-foreground">{Math.round(factor.weight * 100)}% weight</span>
      </div>
      <p className="text-right font-mono text-sm tabular-nums">
        <span className="text-muted-foreground">{factor.score} × {factor.weight.toFixed(2)} = </span>
        <span className="font-semibold">{factor.contribution.toFixed(1)}</span>
      </p>
      <div
        className="col-span-2 h-1.5 overflow-hidden rounded-full bg-muted"
        role="meter"
        aria-valuenow={factor.score}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${factor.label} factor score`}
      >
        <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${factor.score}%`, background: factor.color }} />
      </div>
    </li>
  )
}

export function AnalysisPanel({
  lead,
  analyzing,
  completed,
  onToggleRecommendation,
  onReanalyze,
  onClose,
}: {
  lead: QualifiedLead | null
  analyzing: boolean
  completed: Set<string>
  onToggleRecommendation: (id: string) => void
  onReanalyze: (lead: QualifiedLead) => void
  onClose: () => void
}) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!lead) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lead?.id, onClose]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!lead) return null

  const sortedByImpact = [...lead.factors].sort((a, b) => b.contribution - a.contribution)
  const strengths = sortedByImpact.filter((f) => f.sentiment === 'positive')
  const concerns = sortedByImpact.filter((f) => f.sentiment !== 'positive')
  const factor = (key: FactorResult['key']) => lead.factors.find((f) => f.key === key)!
  const recs = recommendationsFor(lead)

  const attributes = [
    { label: 'Organization Type', value: lead.organizationType, score: factor('organizationType').score },
    { label: 'Product Interest', value: lead.productInterest, score: factor('productInterest').score },
    { label: 'Purchase Intent', value: <LevelIndicator level={lead.purchaseIntent} />, score: factor('purchaseIntent').score },
    { label: 'Engagement Level', value: <LevelIndicator level={lead.engagementLevel} />, score: factor('engagement').score },
    { label: 'Business Potential', value: `${currency.format(lead.potentialValue)} / yr`, score: factor('businessPotential').score },
    { label: 'Geographic Relevance', value: `${lead.territory} · ${lead.location}`, score: factor('geographic').score },
  ]

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="analysis-title">
      <div className="absolute inset-0 bg-sidebar/40 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-2xl flex-col bg-card shadow-2xl animate-in slide-in-from-right duration-200">
        <header className="flex items-start justify-between gap-4 border-b border-border p-6">
          <div className="min-w-0">
            <p className="font-mono text-xs text-muted-foreground">
              {lead.id} · Explainable AI analysis
            </p>
            <h2 id="analysis-title" className="mt-1 text-lg font-semibold">
              {lead.name}
            </h2>
            <p className="text-sm text-muted-foreground">
              {lead.title} · {lead.organization}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            aria-label="Close analysis"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </header>

        <div className={cn('flex-1 overflow-y-auto transition-opacity', analyzing && 'opacity-50')} aria-busy={analyzing}>
          <section className="flex flex-col gap-5 border-b border-border p-6 sm:flex-row sm:items-center">
            <ScoreRing score={lead.score} color={tierColors[lead.tier]} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-medium text-muted-foreground">Overall AI Score</h3>
                <TierBadge tier={lead.tier} />
                <ScoreDelta score={lead.score} previous={lead.previousScore} />
              </div>
              <p className="mt-2 text-sm leading-relaxed text-pretty">
                {lead.tier === 'High'
                  ? `A high-potential opportunity. ${strengths[0]?.label ?? 'Several factors'} and ${strengths[1]?.label.toLowerCase() ?? 'overall fit'} drive most of the score.`
                  : lead.tier === 'Medium'
                    ? `A promising lead with room to grow. ${concerns[0]?.label ?? 'Some factors'} is holding the score back.`
                    : `Low current potential. ${concerns[0]?.label ?? 'Several factors'} and ${concerns[1]?.label.toLowerCase() ?? 'other factors'} score below target.`}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">Last analyzed at {time.format(lead.analyzedAt)}</p>
            </div>
          </section>

          <section className="border-b border-border p-6" aria-labelledby="attributes-heading">
            <h3 id="attributes-heading" className="mb-3 text-sm font-semibold">
              Scoring inputs
            </h3>
            <dl className="grid gap-3 sm:grid-cols-2">
              {attributes.map((a) => (
                <div key={a.label} className="rounded-lg border border-border p-3">
                  <dt className="flex items-center justify-between text-xs text-muted-foreground">
                    {a.label}
                    <span className="font-mono tabular-nums">{a.score}/100</span>
                  </dt>
                  <dd className="mt-1 text-sm font-medium">{a.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="border-b border-border p-6" aria-labelledby="breakdown-heading">
            <div className="mb-4 flex items-baseline justify-between gap-2">
              <h3 id="breakdown-heading" className="text-sm font-semibold">
                Score breakdown
              </h3>
              <p className="text-xs text-muted-foreground">Factor score × weight</p>
            </div>
            <div className="mb-1.5 flex h-3 overflow-hidden rounded-full bg-muted" aria-hidden="true">
              {lead.factors.map((f) => (
                <div
                  key={f.key}
                  title={`${f.label}: ${f.contribution.toFixed(1)} pts`}
                  className="h-full border-r-2 border-card transition-[width] duration-500 last:border-r-0"
                  style={{ width: `${f.contribution}%`, background: f.color }}
                />
              ))}
            </div>
            <div className="mb-5 flex justify-between font-mono text-[11px] text-muted-foreground">
              <span>0</span>
              <span>100</span>
            </div>
            <ul className="flex flex-col gap-4">
              {lead.factors.map((f) => (
                <FactorRow key={f.key} factor={f} />
              ))}
            </ul>
            <div className="mt-5 flex items-center justify-between rounded-lg bg-muted/60 px-4 py-3 text-sm">
              <span className="font-medium">Final AI score</span>
              <span className="font-mono tabular-nums">
                <span className="text-muted-foreground">
                  {lead.factors.map((f) => f.contribution.toFixed(1)).join(' + ')} ≈{' '}
                </span>
                <span className="font-semibold">{lead.score}</span>
              </span>
            </div>
          </section>

          <section className="border-b border-border p-6" aria-labelledby="reasons-heading">
            <h3 id="reasons-heading" className="mb-3 text-sm font-semibold">
              Why this score
            </h3>
            <ul className="flex flex-col gap-3">
              {[...strengths, ...concerns].map((f) => {
                const { icon: Icon, tone } = sentimentIcon[f.sentiment]
                return (
                  <li key={f.key} className="flex gap-3">
                    <Icon className={cn('mt-0.5 size-4 shrink-0', tone)} aria-hidden="true" />
                    <p className="text-sm leading-relaxed">
                      <span className="font-medium">{f.label}: </span>
                      <span className="text-muted-foreground">{f.reason}</span>
                      <span className="sr-only">
                        {' '}
                        ({f.sentiment === 'positive' ? 'strength' : f.sentiment === 'neutral' ? 'neutral' : 'concern'})
                      </span>
                    </p>
                  </li>
                )
              })}
            </ul>
          </section>

          <section className="p-6" aria-labelledby="lead-recs-heading">
            <h3 id="lead-recs-heading" className="mb-3 text-sm font-semibold">
              Recommended actions
            </h3>
            <ul className="flex flex-col gap-2.5">
              {recs.map((rec) => (
                <li key={rec.id}>
                  <RecommendationItem
                    rec={rec}
                    done={completed.has(rec.id)}
                    onToggle={() => onToggleRecommendation(rec.id)}
                  />
                </li>
              ))}
            </ul>
          </section>
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-border p-4">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button onClick={() => onReanalyze(lead)} disabled={analyzing}>
            <RefreshCw className={cn('size-4', analyzing && 'animate-spin')} aria-hidden="true" />
            {analyzing ? 'Re-analyzing...' : 'Re-analyze'}
          </Button>
        </footer>
      </aside>
    </div>
  )
}
