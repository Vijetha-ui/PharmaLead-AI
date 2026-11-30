'use client'

import { useState } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { Panel } from '@/components/shared/card'
import { ChartTooltip } from './chart-tooltip'
import { qualificationDistribution } from '@/lib/mock-data'
import { cn } from '@/lib/utils'

export function QualificationChart() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const total = qualificationDistribution.reduce((sum, d) => sum + d.value, 0)
  const active = activeIndex !== null ? qualificationDistribution[activeIndex] : null

  return (
    <Panel title="Lead Qualification Distribution" description="AI qualification stage across all leads">
      <div className="relative mx-auto h-52 max-w-60">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={qualificationDistribution}
              dataKey="value"
              nameKey="stage"
              innerRadius="68%"
              outerRadius="100%"
              paddingAngle={2}
              stroke="none"
              onMouseLeave={() => setActiveIndex(null)}
              onMouseEnter={(_, index) => setActiveIndex(index)}
            >
              {qualificationDistribution.map((entry, index) => (
                <Cell
                  key={entry.stage}
                  fill={entry.color}
                  opacity={activeIndex === null || activeIndex === index ? 1 : 0.35}
                />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <p className="font-mono text-2xl font-semibold tabular-nums">
            {(active?.value ?? total).toLocaleString()}
          </p>
          <p className="text-xs text-muted-foreground">{active?.stage ?? 'Total leads'}</p>
        </div>
      </div>
      <ul className="mt-5 flex flex-col gap-1">
        {qualificationDistribution.map((entry, index) => (
          <li key={entry.stage}>
            <button
              type="button"
              onMouseEnter={() => setActiveIndex(index)}
              onMouseLeave={() => setActiveIndex(null)}
              onFocus={() => setActiveIndex(index)}
              onBlur={() => setActiveIndex(null)}
              className={cn(
                'flex w-full items-center justify-between rounded-md px-2 py-1.5 text-sm transition-colors',
                activeIndex === index ? 'bg-muted' : 'hover:bg-muted/60',
              )}
            >
              <span className="flex items-center gap-2 text-muted-foreground">
                <span className="size-2.5 rounded-sm" style={{ background: entry.color }} aria-hidden="true" />
                {entry.stage}
              </span>
              <span className="flex items-center gap-3">
                <span className="font-mono font-medium tabular-nums">{entry.value.toLocaleString()}</span>
                <span className="w-11 text-right font-mono text-xs text-muted-foreground tabular-nums">
                  {((entry.value / total) * 100).toFixed(1)}%
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
