'use client'

import { useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Panel, Segmented } from '@/components/shared/card'
import { ChartTooltip } from '@/components/dashboard/chart-tooltip'
import { cn } from '@/lib/utils'
import { qualificationSummary, tierColors, tierTrend, type PotentialTier } from '@/lib/qualification'

type View = 'distribution' | 'trend'

const tiers: { tier: PotentialTier; label: string; range: string; value: number }[] = [
  { tier: 'High', label: 'High Priority', range: 'Score 78–100', value: qualificationSummary.high },
  { tier: 'Medium', label: 'Medium Priority', range: 'Score 62–77', value: qualificationSummary.medium },
  { tier: 'Low', label: 'Low Priority', range: 'Score 0–61', value: qualificationSummary.low },
]

const axisProps = {
  tickLine: false,
  axisLine: false,
  tick: { fill: 'var(--muted-foreground)', fontSize: 12 },
}

export function QualificationOverviewChart({
  selected,
  onSelect,
}: {
  selected: PotentialTier | null
  onSelect: (tier: PotentialTier | null) => void
}) {
  const [view, setView] = useState<View>('distribution')
  const [hovered, setHovered] = useState<PotentialTier | null>(null)
  const focus = hovered ?? selected
  const data = tiers.map((t) => ({ ...t, color: tierColors[t.tier] }))

  return (
    <Panel
      title="AI Qualification Overview"
      description="Distribution of analyzed leads by AI priority tier. Select a tier to filter the scoring table."
      action={
        <Segmented
          label="Chart view"
          value={view}
          onChange={setView}
          options={[
            { value: 'distribution', label: 'Distribution' },
            { value: 'trend', label: '6-month trend' },
          ]}
        />
      }
    >
      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="h-64 min-w-0 flex-1">
          <ResponsiveContainer width="100%" height="100%">
            {view === 'distribution' ? (
              <BarChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} barCategoryGap="28%">
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis dataKey="label" {...axisProps} />
                <YAxis {...axisProps} />
                <Tooltip cursor={{ fill: 'var(--muted)', opacity: 0.5 }} content={<ChartTooltip />} />
                <Bar
                  dataKey="value"
                  name="Leads"
                  radius={[6, 6, 0, 0]}
                  className="cursor-pointer"
                  onMouseLeave={() => setHovered(null)}
                  onClick={(entry) => {
                    const tier = (entry as unknown as { tier: PotentialTier }).tier
                    onSelect(selected === tier ? null : tier)
                  }}
                >
                  {data.map((entry) => (
                    <Cell
                      key={entry.tier}
                      fill={entry.color}
                      opacity={focus === null || focus === entry.tier ? 1 : 0.3}
                      onMouseEnter={() => setHovered(entry.tier)}
                    />
                  ))}
                </Bar>
              </BarChart>
            ) : (
              <AreaChart data={tierTrend} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis dataKey="month" {...axisProps} />
                <YAxis {...axisProps} />
                <Tooltip content={<ChartTooltip />} />
                {(['Low', 'Medium', 'High'] as PotentialTier[]).map((tier) => (
                  <Area
                    key={tier}
                    type="monotone"
                    dataKey={tier}
                    name={`${tier} priority`}
                    stackId="tiers"
                    stroke={tierColors[tier]}
                    fill={tierColors[tier]}
                    strokeWidth={2}
                    fillOpacity={focus === null || focus === tier ? 0.25 : 0.05}
                    strokeOpacity={focus === null || focus === tier ? 1 : 0.25}
                  />
                ))}
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>

        <ul className="flex flex-col gap-2 lg:w-60" aria-label="Priority tiers">
          {tiers.map((t) => {
            const active = selected === t.tier
            const pct = ((t.value / qualificationSummary.total) * 100).toFixed(1)
            return (
              <li key={t.tier}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelect(active ? null : t.tier)}
                  onMouseEnter={() => setHovered(t.tier)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(t.tier)}
                  onBlur={() => setHovered(null)}
                  className={cn(
                    'flex w-full flex-col gap-2 rounded-lg border p-3 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
                    active ? 'border-primary/40 bg-indigo-soft/60' : 'border-border hover:bg-muted/60',
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-medium">
                      <span className="size-2.5 rounded-sm" style={{ background: tierColors[t.tier] }} aria-hidden="true" />
                      {t.label}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">{pct}%</span>
                  </span>
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-lg font-semibold tabular-nums">{t.value.toLocaleString()}</span>
                    <span className="text-xs text-muted-foreground">{t.range}</span>
                  </span>
                  <span className="h-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                    <span className="block h-full rounded-full" style={{ width: `${pct}%`, background: tierColors[t.tier] }} />
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </Panel>
  )
}
