'use client'

import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Panel, Segmented } from '@/components/shared/card'
import { ChartTooltip } from './chart-tooltip'
import { territoryPerformance } from '@/lib/mock-data'

type Metric = 'volume' | 'conversion' | 'pipeline'

const data = territoryPerformance.map((t) => ({
  ...t,
  conversion: Number(((t.converted / t.leads) * 100).toFixed(1)),
}))

export function TerritoryChart() {
  const [metric, setMetric] = useState<Metric>('volume')
  const axisTick = { fill: 'var(--muted-foreground)', fontSize: 12 }

  return (
    <Panel
      title="Territory Performance"
      description={
        metric === 'volume'
          ? 'Leads, qualified and converted by territory'
          : metric === 'conversion'
            ? 'Lead-to-customer conversion rate by territory'
            : 'Open pipeline value by territory ($M)'
      }
      action={
        <Segmented
          label="Metric"
          value={metric}
          onChange={setMetric}
          options={[
            { value: 'volume', label: 'Volume' },
            { value: 'conversion', label: 'Conversion' },
            { value: 'pipeline', label: 'Pipeline' },
          ]}
        />
      }
    >
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 4, left: -16, bottom: 0 }} barGap={4}>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis dataKey="territory" tickLine={false} axisLine={false} tick={axisTick} />
            <YAxis tickLine={false} axisLine={false} tick={axisTick} />
            {metric === 'volume' && (
              <>
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--muted)' }} />
                <Bar dataKey="leads" name="Leads" fill="var(--chart-5)" radius={[4, 4, 0, 0]} maxBarSize={22} />
                <Bar dataKey="qualified" name="Qualified" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={22} />
                <Bar dataKey="converted" name="Converted" fill="var(--chart-2)" radius={[4, 4, 0, 0]} maxBarSize={22} />
              </>
            )}
            {metric === 'conversion' && (
              <>
                <Tooltip content={<ChartTooltip valueSuffix="%" />} cursor={{ fill: 'var(--muted)' }} />
                <Bar dataKey="conversion" name="Conversion" fill="var(--chart-2)" radius={[4, 4, 0, 0]} maxBarSize={40} />
              </>
            )}
            {metric === 'pipeline' && (
              <>
                <Tooltip content={<ChartTooltip valueSuffix="M" />} cursor={{ fill: 'var(--muted)' }} />
                <Bar dataKey="pipeline" name="Pipeline $" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={40} />
              </>
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
      {metric === 'volume' && (
        <div className="mt-3 flex flex-wrap justify-center gap-5 text-xs text-muted-foreground">
          {[
            ['Leads', 'var(--chart-5)'],
            ['Qualified', 'var(--chart-1)'],
            ['Converted', 'var(--chart-2)'],
          ].map(([label, color]) => (
            <span key={label} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm" style={{ background: color }} aria-hidden="true" />
              {label}
            </span>
          ))}
        </div>
      )}
    </Panel>
  )
}
