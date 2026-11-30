'use client'

import { useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Panel, Segmented } from '@/components/shared/card'
import { ChartTooltip } from './chart-tooltip'
import { monthlyAcquisition } from '@/lib/mock-data'

type Range = '3m' | '6m' | '12m'
const rangeMonths: Record<Range, number> = { '3m': 3, '6m': 6, '12m': 12 }

export function LeadAcquisitionChart() {
  const [range, setRange] = useState<Range>('12m')
  const data = monthlyAcquisition.slice(-rangeMonths[range])
  const totalLeads = data.reduce((sum, d) => sum + d.leads, 0)
  const totalQualified = data.reduce((sum, d) => sum + d.qualified, 0)

  return (
    <Panel
      title="Monthly Lead Acquisition"
      description="New inbound and outbound leads vs. AI-qualified leads"
      action={
        <Segmented
          label="Date range"
          value={range}
          onChange={setRange}
          options={[
            { value: '3m', label: '3M' },
            { value: '6m', label: '6M' },
            { value: '12m', label: '12M' },
          ]}
        />
      }
    >
      <div className="mb-4 flex flex-wrap gap-6">
        <Legend color="var(--chart-1)" label="Total leads" value={totalLeads} />
        <Legend color="var(--chart-2)" label="Qualified" value={totalQualified} />
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="fillLeads" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.22} />
                <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="fillQualified" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.22} />
                <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'var(--border)' }} />
            <Area
              type="monotone"
              dataKey="leads"
              name="Total leads"
              stroke="var(--chart-1)"
              strokeWidth={2}
              fill="url(#fillLeads)"
            />
            <Area
              type="monotone"
              dataKey="qualified"
              name="Qualified"
              stroke="var(--chart-2)"
              strokeWidth={2}
              fill="url(#fillQualified)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  )
}

function Legend({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <div>
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <span className="size-2 rounded-full" style={{ background: color }} aria-hidden="true" />
        {label}
      </p>
      <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums">{value.toLocaleString()}</p>
    </div>
  )
}
