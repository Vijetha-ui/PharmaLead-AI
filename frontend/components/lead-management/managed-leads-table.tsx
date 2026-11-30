'use client'

import { useState } from 'react'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Eye, SearchX, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AiScore, PriorityBadge, StatusBadge } from '@/components/leads/lead-badges'
import type { ManagedLead } from '@/lib/lead-management-data'

const PAGE_SIZE = 10

export function ManagedLeadsTable({
  leads,
  onSelect,
  onRemove,
  highlightId,
}: {
  leads: ManagedLead[]
  onSelect: (lead: ManagedLead) => void
  onRemove: (lead: ManagedLead) => void
  highlightId: string | null
}) {
  const [sortDir, setSortDir] = useState<'desc' | 'asc' | null>(null)
  const [page, setPage] = useState(0)

  const sorted = sortDir
    ? [...leads].sort((a, b) => (sortDir === 'desc' ? b.aiScore - a.aiScore : a.aiScore - b.aiScore))
    : leads
  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount - 1)
  const rows = sorted.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE)

  const toggleSort = () => setSortDir((d) => (d === null ? 'desc' : d === 'desc' ? 'asc' : null))
  const SortIcon = sortDir === 'asc' ? ArrowUp : ArrowDown

  if (leads.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 px-5 py-16 text-center">
        <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <SearchX className="size-5" aria-hidden="true" />
        </span>
        <p className="font-medium">No leads match your filters</p>
        <p className="text-sm text-muted-foreground">Try a different search term or clear some filters.</p>
      </div>
    )
  }

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1180px] text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
              <th scope="col" className="whitespace-nowrap px-5 py-3 font-medium">Lead ID</th>
              <th scope="col" className="px-3 py-3 font-medium">Contact Name</th>
              <th scope="col" className="px-3 py-3 font-medium">Organization</th>
              <th scope="col" className="px-3 py-3 font-medium">Organization Type</th>
              <th scope="col" className="px-3 py-3 font-medium">Product Interest</th>
              <th scope="col" className="px-3 py-3 font-medium">Location</th>
              <th
                scope="col"
                className="px-3 py-3 font-medium"
                aria-sort={sortDir === 'asc' ? 'ascending' : sortDir === 'desc' ? 'descending' : 'none'}
              >
                <button
                  type="button"
                  onClick={toggleSort}
                  className="inline-flex items-center gap-1 uppercase tracking-wide hover:text-foreground"
                >
                  AI Score
                  <SortIcon className={sortDir ? 'size-3.5 text-primary' : 'size-3.5 opacity-40'} aria-hidden="true" />
                </button>
              </th>
              <th scope="col" className="px-3 py-3 font-medium">Priority</th>
              <th scope="col" className="px-3 py-3 font-medium">Status</th>
              <th scope="col" className="px-5 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((lead) => (
              <tr
                key={lead.id}
                onClick={() => onSelect(lead)}
                className={
                  'cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-muted/50 ' +
                  (highlightId === lead.id ? 'bg-teal-soft/60' : '')
                }
              >
                <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-muted-foreground">{lead.id}</td>
                <td className="px-3 py-3.5">
                  <p className="font-medium text-foreground">{lead.name}</p>
                  <p className="text-xs text-muted-foreground">{lead.title}</p>
                </td>
                <td className="px-3 py-3.5 font-medium">{lead.organization}</td>
                <td className="px-3 py-3.5 text-muted-foreground">{lead.organizationType}</td>
                <td className="px-3 py-3.5">{lead.productInterest}</td>
                <td className="px-3 py-3.5">
                  <p>{lead.location}</p>
                  <p className="text-xs text-muted-foreground">{lead.territory}</p>
                </td>
                <td className="px-3 py-3.5">
                  <AiScore score={lead.aiScore} />
                </td>
                <td className="px-3 py-3.5">
                  <PriorityBadge priority={lead.priority} />
                </td>
                <td className="px-3 py-3.5">
                  <StatusBadge status={lead.status} />
                </td>
                <td className="px-5 py-3.5">
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`View details for ${lead.name}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        onSelect(lead)
                      }}
                    >
                      <Eye aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-muted-foreground hover:bg-danger-soft hover:text-destructive"
                      aria-label={`Remove ${lead.name}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        onRemove(lead)
                      }}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <nav
        className="flex items-center justify-between gap-3 border-t border-border px-5 py-3 text-sm"
        aria-label="Leads pagination"
      >
        <p className="text-muted-foreground">
          {currentPage * PAGE_SIZE + 1}–{Math.min((currentPage + 1) * PAGE_SIZE, sorted.length)} of {sorted.length}
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={currentPage === 0}
            onClick={() => setPage(currentPage - 1)}
          >
            <ChevronLeft aria-hidden="true" />
            Previous
          </Button>
          <span className="text-muted-foreground">
            Page {currentPage + 1} of {pageCount}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={currentPage >= pageCount - 1}
            onClick={() => setPage(currentPage + 1)}
          >
            Next
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
      </nav>
    </>
  )
}
