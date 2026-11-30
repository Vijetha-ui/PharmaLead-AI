'use client'

import { Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { organizationTypes, priorities, statuses, territories } from '@/lib/lead-management-data'
import { controlClass, Select } from './form-controls'

export interface LeadFilterState {
  query: string
  territory: string
  organizationType: string
  priority: string
  status: string
}

export const emptyFilters: LeadFilterState = {
  query: '',
  territory: '',
  organizationType: '',
  priority: '',
  status: '',
}

export function LeadFilters({
  value,
  onChange,
  resultCount,
  totalCount,
}: {
  value: LeadFilterState
  onChange: (value: LeadFilterState) => void
  resultCount: number
  totalCount: number
}) {
  const update = (key: keyof LeadFilterState) => (next: string) => onChange({ ...value, [key]: next })
  const activeCount = Object.entries(value).filter(([key, v]) => key !== 'query' && v).length
  const hasFilters = activeCount > 0 || value.query.length > 0

  return (
    <div className="flex flex-col gap-3 border-b border-border px-5 pb-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[minmax(240px,1.6fr)_repeat(4,minmax(0,1fr))]">
        <div className="relative md:col-span-2 xl:col-span-1">
          <label htmlFor="lead-search" className="sr-only">
            Search by lead or organization name
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id="lead-search"
            type="search"
            value={value.query}
            onChange={(e) => update('query')(e.target.value)}
            placeholder="Search lead or organization..."
            className={cn(controlClass, 'pl-9')}
          />
        </div>
        <Select
          aria-label="Filter by territory"
          value={value.territory}
          onChange={(e) => update('territory')(e.target.value)}
          options={territories}
          placeholder="All territories"
        />
        <Select
          aria-label="Filter by organization type"
          value={value.organizationType}
          onChange={(e) => update('organizationType')(e.target.value)}
          options={organizationTypes}
          placeholder="All organization types"
        />
        <Select
          aria-label="Filter by priority"
          value={value.priority}
          onChange={(e) => update('priority')(e.target.value)}
          options={priorities}
          placeholder="All priorities"
        />
        <Select
          aria-label="Filter by lead status"
          value={value.status}
          onChange={(e) => update('status')(e.target.value)}
          options={statuses}
          placeholder="All statuses"
        />
      </div>
      <div className="flex min-h-7 items-center justify-between gap-3 text-sm">
        <p className="text-muted-foreground" aria-live="polite">
          Showing <span className="font-medium text-foreground">{resultCount}</span> of {totalCount} leads
          {activeCount > 0 && ` · ${activeCount} filter${activeCount > 1 ? 's' : ''} applied`}
        </p>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={() => onChange(emptyFilters)}>
            <X aria-hidden="true" />
            Clear filters
          </Button>
        )}
      </div>
    </div>
  )
}
