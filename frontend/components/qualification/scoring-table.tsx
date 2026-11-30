'use client'

import { ArrowDown, ArrowUp, RefreshCw, ScanSearch, Search } from 'lucide-react'
import { Segmented } from '@/components/shared/card'
import { AiScore } from '@/components/leads/lead-badges'
import { controlClass } from '@/components/lead-management/form-controls'
import { cn } from '@/lib/utils'
import type { PotentialTier, QualifiedLead } from '@/lib/qualification'
import { LevelIndicator, ScoreDelta, TierBadge } from './qualification-badges'

export type SortDirection = 'desc' | 'asc'
export type TierFilter = PotentialTier | 'All'

interface ScoringTableProps {
  leads: QualifiedLead[]
  total: number
  query: string
  onQueryChange: (q: string) => void
  tier: TierFilter
  onTierChange: (tier: TierFilter) => void
  sort: SortDirection
  onToggleSort: () => void
  selectedId: string | null
  analyzingIds: Set<string>
  onSelect: (lead: QualifiedLead) => void
  onReanalyze: (lead: QualifiedLead) => void
}

const headers = [
  'Lead Name',
  'Organization',
  'Organization Type',
  'Product Interest',
  'Engagement Level',
  'Purchase Intent',
]

export function ScoringTable({
  leads,
  total,
  query,
  onQueryChange,
  tier,
  onTierChange,
  sort,
  onToggleSort,
  selectedId,
  analyzingIds,
  onSelect,
  onReanalyze,
}: ScoringTableProps) {
  const SortIcon = sort === 'desc' ? ArrowDown : ArrowUp

  return (
    <section className="flex flex-col rounded-xl border border-border bg-card shadow-[0_1px_2px_0_rgb(16_24_40/0.04)]">
      <header className="flex flex-col gap-4 px-5 pt-5">
        <div>
          <h2 className="text-[15px] font-semibold">Lead Scoring</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Select a lead to see exactly how its AI score was calculated.
          </p>
        </div>
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative md:w-80">
            <label htmlFor="qualification-search" className="sr-only">
              Search leads
            </label>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              id="qualification-search"
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Search lead, organization or product..."
              className={cn(controlClass, 'pl-9')}
            />
          </div>
          <Segmented
            label="Filter by priority"
            value={tier}
            onChange={onTierChange}
            options={[
              { value: 'All', label: 'All' },
              { value: 'High', label: 'High' },
              { value: 'Medium', label: 'Medium' },
              { value: 'Low', label: 'Low' },
            ]}
          />
        </div>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          Showing <span className="font-medium text-foreground">{leads.length}</span> of {total} sampled leads
        </p>
      </header>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[1120px] text-left text-sm">
          <thead>
            <tr className="border-y border-border bg-muted/40 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
              {headers.map((h) => (
                <th key={h} scope="col" className="px-4 py-3 font-medium first:pl-5">
                  {h}
                </th>
              ))}
              <th scope="col" className="px-4 py-3 font-medium" aria-sort={sort === 'desc' ? 'descending' : 'ascending'}>
                <button
                  type="button"
                  onClick={onToggleSort}
                  className="inline-flex items-center gap-1 uppercase tracking-wider hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 rounded"
                >
                  AI Score
                  <SortIcon className="size-3.5" aria-hidden="true" />
                  <span className="sr-only">, sorted {sort === 'desc' ? 'highest first' : 'lowest first'}. Toggle sort.</span>
                </button>
              </th>
              <th scope="col" className="px-4 py-3 font-medium">Priority</th>
              <th scope="col" className="px-4 py-3 pr-5 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => {
              const analyzing = analyzingIds.has(lead.id)
              return (
                <tr
                  key={lead.id}
                  onClick={() => onSelect(lead)}
                  className={cn(
                    'cursor-pointer border-b border-border transition-colors last:border-b-0 hover:bg-muted/50',
                    selectedId === lead.id && 'bg-indigo-soft/50',
                  )}
                >
                  <td className="min-w-48 px-4 py-3.5 pl-5">
                    <p className="font-medium">{lead.name}</p>
                    <p className="text-xs text-muted-foreground">{lead.title}</p>
                  </td>
                  <td className="min-w-48 px-4 py-3.5">{lead.organization}</td>
                  <td className="min-w-40 px-4 py-3.5 text-muted-foreground">{lead.organizationType}</td>
                  <td className="px-4 py-3.5 whitespace-nowrap">{lead.productInterest}</td>
                  <td className="px-4 py-3.5">
                    <LevelIndicator level={lead.engagementLevel} />
                  </td>
                  <td className="px-4 py-3.5">
                    <LevelIndicator level={lead.purchaseIntent} />
                  </td>
                  <td className="px-4 py-3.5">
                    <div className={cn('flex items-center gap-2 transition-opacity', analyzing && 'opacity-40')}>
                      <AiScore score={lead.score} />
                      <ScoreDelta score={lead.score} previous={lead.previousScore} />
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <TierBadge tier={lead.tier} />
                  </td>
                  <td className="px-4 py-3.5 pr-5">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onSelect(lead)
                        }}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-primary hover:bg-indigo-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                      >
                        <ScanSearch className="size-3.5" aria-hidden="true" />
                        Analyze
                      </button>
                      <button
                        type="button"
                        disabled={analyzing}
                        onClick={(e) => {
                          e.stopPropagation()
                          onReanalyze(lead)
                        }}
                        className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                        aria-label={`Re-analyze ${lead.name}`}
                        title="Re-analyze"
                      >
                        <RefreshCw className={cn('size-3.5', analyzing && 'animate-spin')} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
            {leads.length === 0 && (
              <tr>
                <td colSpan={9} className="px-5 py-14 text-center text-sm text-muted-foreground">
                  No leads match your search and priority filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
