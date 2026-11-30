'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowDown, ArrowRight, ArrowUp, Search } from 'lucide-react'
import { Panel, Segmented } from '@/components/shared/card'
import { AiScore, PriorityBadge, StatusBadge } from './lead-badges'
import { LeadDetailDrawer } from './lead-detail-drawer'
import type { Lead, Priority } from '@/lib/mock-data'

type PriorityFilter = 'all' | Priority

interface LeadsTableProps {
  leads: Lead[]
  title?: string
  description?: string
  limit?: number
  showViewAll?: boolean
}

export function LeadsTable({
  leads,
  title = 'Recent Leads',
  description = 'Latest leads scored by the PharmaLead qualification model',
  limit,
  showViewAll = false,
}: LeadsTableProps) {
  const [query, setQuery] = useState('')
  const [priority, setPriority] = useState<PriorityFilter>('all')
  const [sortDir, setSortDir] = useState<'desc' | 'asc' | null>(null)
  const [selected, setSelected] = useState<Lead | null>(null)

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    let result = leads.filter((lead) => {
      if (priority !== 'all' && lead.priority !== priority) return false
      if (!q) return true
      return [lead.name, lead.organization, lead.productInterest, lead.territory, lead.id]
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
    if (sortDir) {
      result = [...result].sort((a, b) =>
        sortDir === 'desc' ? b.aiScore - a.aiScore : a.aiScore - b.aiScore,
      )
    }
    return limit ? result.slice(0, limit) : result
  }, [leads, query, priority, sortDir, limit])

  const SortIcon = sortDir === 'asc' ? ArrowUp : ArrowDown

  return (
    <>
      <Panel
        title={title}
        description={description}
        bodyClassName="px-0 pb-0"
        action={
          showViewAll ? (
            <Link
              href="/leads"
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              View all leads
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          ) : null
        }
      >
        <div className="flex flex-col gap-3 px-5 pb-4 md:flex-row md:items-center md:justify-between">
          <label className="relative w-full md:max-w-xs">
            <span className="sr-only">Filter leads</span>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by name, account, product…"
              className="h-9 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
            />
          </label>
          <Segmented
            label="Priority filter"
            value={priority}
            onChange={setPriority}
            options={[
              { value: 'all', label: 'All' },
              { value: 'Critical', label: 'Critical' },
              { value: 'High', label: 'High' },
              { value: 'Medium', label: 'Medium' },
              { value: 'Low', label: 'Low' },
            ]}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-sm">
            <thead>
              <tr className="border-y border-border bg-muted/50 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <th scope="col" className="px-5 py-3 font-medium">Lead</th>
                <th scope="col" className="px-3 py-3 font-medium">Organization</th>
                <th scope="col" className="px-3 py-3 font-medium">Product Interest</th>
                <th scope="col" className="px-3 py-3 font-medium">Territory</th>
                <th
                  scope="col"
                  className="px-3 py-3 font-medium"
                  aria-sort={sortDir === 'asc' ? 'ascending' : sortDir === 'desc' ? 'descending' : 'none'}
                >
                  <button
                    type="button"
                    onClick={() => setSortDir((d) => (d === 'desc' ? 'asc' : d === 'asc' ? null : 'desc'))}
                    className="inline-flex items-center gap-1 uppercase hover:text-foreground"
                  >
                    AI Score
                    <SortIcon className={sortDir ? 'size-3.5 text-primary' : 'size-3.5 opacity-40'} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" className="px-3 py-3 font-medium">Priority</th>
                <th scope="col" className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((lead) => (
                <tr
                  key={lead.id}
                  className="cursor-pointer border-b border-border last:border-0 transition-colors hover:bg-muted/40"
                  onClick={() => setSelected(lead)}
                >
                  <td className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelected(lead)
                      }}
                      className="flex items-center gap-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/40 rounded-md"
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-indigo-soft text-xs font-semibold text-primary">
                        {initials(lead.name)}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-foreground">{lead.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">{lead.title}</span>
                      </span>
                    </button>
                  </td>
                  <td className="max-w-56 truncate px-3 py-3.5 text-foreground">{lead.organization}</td>
                  <td className="px-3 py-3.5 text-muted-foreground">{lead.productInterest}</td>
                  <td className="px-3 py-3.5 text-muted-foreground">{lead.territory}</td>
                  <td className="px-3 py-3.5">
                    <AiScore score={lead.aiScore} />
                  </td>
                  <td className="px-3 py-3.5">
                    <PriorityBadge priority={lead.priority} />
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={lead.status} />
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-muted-foreground">
                    No leads match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
      <LeadDetailDrawer lead={selected} onClose={() => setSelected(null)} />
    </>
  )
}

function initials(name: string) {
  return name
    .replace(/^Dr\.\s*/, '')
    .split(/[\s,]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}
