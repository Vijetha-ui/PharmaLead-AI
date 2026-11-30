import { Panel } from '@/components/shared/card'
import { factorDefinitions } from '@/lib/qualification'

export function ModelWeightsPanel({ averageScore, sampleSize }: { averageScore: number; sampleSize: number }) {
  return (
    <Panel title="Scoring Model" description="PharmaLead Qualification Model v3.2 factor weights">
      <div className="mb-5 flex items-center justify-between rounded-lg bg-muted/60 px-4 py-3">
        <div>
          <p className="text-xs text-muted-foreground">Avg. score (sample)</p>
          <p className="font-mono text-xl font-semibold tabular-nums">{averageScore}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Leads in view</p>
          <p className="font-mono text-xl font-semibold tabular-nums">{sampleSize}</p>
        </div>
      </div>
      <ul className="flex flex-col gap-3.5">
        {factorDefinitions.map((factor) => (
          <li key={factor.key}>
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span className="flex items-center gap-2">
                <span className="size-2.5 rounded-sm" style={{ background: factor.color }} aria-hidden="true" />
                {factor.label}
              </span>
              <span className="font-mono text-xs font-semibold tabular-nums">{Math.round(factor.weight * 100)}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <div className="h-full rounded-full" style={{ width: `${factor.weight * 400}%`, background: factor.color }} />
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
        Each factor is scored 0–100 from CRM, engagement and market data, then multiplied by its weight. The weighted
        sum is the final AI score.
      </p>
    </Panel>
  )
}
