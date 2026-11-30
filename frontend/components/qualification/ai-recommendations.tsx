'use client'

import { useMemo, useState } from 'react'
import { Panel, Segmented } from '@/components/shared/card'
import { recommendationsFor, type QualifiedLead, type Recommendation, type RecommendationKind } from '@/lib/qualification'
import { RecommendationItem } from './recommendation-item'

type KindFilter = RecommendationKind | 'all'

const urgencyRank: Record<Recommendation['urgency'], number> = { Today: 0, 'This week': 1, 'This month': 2 }

export function AiRecommendations({
  leads,
  completed,
  onToggle,
  onOpenLead,
}: {
  leads: QualifiedLead[]
  completed: Set<string>
  onToggle: (id: string) => void
  onOpenLead: (lead: QualifiedLead) => void
}) {
  const [kind, setKind] = useState<KindFilter>('all')

  const items = useMemo(
    () =>
      leads
        .flatMap((lead) => recommendationsFor(lead).map((rec) => ({ rec, lead })))
        .filter(({ rec }) => kind === 'all' || rec.kind === kind)
        .sort((a, b) => urgencyRank[a.rec.urgency] - urgencyRank[b.rec.urgency] || b.lead.score - a.lead.score)
        .slice(0, 6),
    [leads, kind],
  )

  return (
    <Panel
      title="AI Recommendations"
      description="Next best actions generated from each lead's scoring factors."
      action={
        <Segmented
          label="Recommendation type"
          value={kind}
          onChange={setKind}
          options={[
            { value: 'all', label: 'All' },
            { value: 'escalate', label: 'Escalate' },
            { value: 'demo', label: 'Demos' },
            { value: 'follow-up', label: 'Follow-ups' },
            { value: 'information', label: 'Product info' },
          ]}
        />
      }
    >
      {items.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">No recommendations of this type right now.</p>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {items.map(({ rec, lead }) => (
            <li key={rec.id}>
              <RecommendationItem
                rec={rec}
                done={completed.has(rec.id)}
                onToggle={() => onToggle(rec.id)}
                context={
                  <button
                    type="button"
                    onClick={() => onOpenLead(lead)}
                    className="mt-0.5 text-left text-xs text-primary hover:underline focus-visible:outline-none focus-visible:underline"
                  >
                    {lead.name} · {lead.organization} · Score {lead.score}
                  </button>
                }
              />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
