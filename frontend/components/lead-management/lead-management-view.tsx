
'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Download, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/shared/card'
import { KpiCard } from '@/components/dashboard/kpi-card'
import {
  buildActivities,
  leadSummary,
  locations,
  managedLeads,
  type LeadSource,
  type ManagedLead,
  type OrganizationType,
} from '@/lib/lead-management-data'
import type { Kpi, LeadStatus, Priority } from '@/lib/mock-data'
import { AddLeadDialog, type NewLeadInput } from './add-lead-dialog'
import { emptyFilters, LeadFilters, type LeadFilterState } from './lead-filters'
import { LeadDetailsDrawer } from './lead-details-drawer'
import { ManagedLeadsTable } from './managed-leads-table'
import { findDuplicateLeads, mergeLeadRecords } from '@/lib/lead-duplicates'

const STORAGE_KEY = 'pharmalead-managed-leads'

const sourceWeight: Record<LeadSource, number> = {
  'KOL Referral': 18,
  'Medical Information Request': 16,
  'Rep Referral': 14,
  'Medical Conference': 12,
  Webinar: 8,
  'Website Inquiry': 6,
  'Trade Publication': 2,
}

const orgWeight: Record<OrganizationType, number> = {
  'Integrated Delivery Network': 16,
  'Academic Medical Center': 15,
  'Hospital System': 14,
  'Cancer Center': 12,
  'Specialty Pharmacy': 9,
  'Specialty Clinic': 7,
  'Group Practice': 4,
}

function scoreLead(input: NewLeadInput) {
  const score = Math.min(
    98,
    48 + sourceWeight[input.source] + orgWeight[input.organizationType]
  )

  const priority: Priority =
    score >= 90
      ? 'Critical'
      : score >= 78
        ? 'High'
        : score >= 60
          ? 'Medium'
          : 'Low'

  return { score, priority }
}

function matches(lead: ManagedLead, f: LeadFilterState) {
  const q = f.query.trim().toLowerCase()

  if (
    q &&
    !lead.name.toLowerCase().includes(q) &&
    !lead.organization.toLowerCase().includes(q) &&
    !lead.email.toLowerCase().includes(q) &&
    !lead.productInterest.toLowerCase().includes(q)
  ) {
    return false
  }

  if (f.territory && lead.territory !== f.territory) return false
  if (f.organizationType && lead.organizationType !== f.organizationType) return false
  if (f.priority && lead.priority !== f.priority) return false
  if (f.status && lead.status !== f.status) return false

  return true
}

export function LeadManagementView() {
  const [leads, setLeads] = useState<ManagedLead[]>(managedLeads)
  const [filters, setFilters] = useState<LeadFilterState>(emptyFilters)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [highlightId, setHighlightId] = useState<string | null>(null)
  const [addedCount, setAddedCount] = useState(0)
  const [loaded, setLoaded] = useState(false)

  // LOAD SAVED LEADS
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)

      if (stored) {
        const data = JSON.parse(stored)

        if (Array.isArray(data.leads)) {
          setLeads(data.leads)
        }

        if (
          typeof data.addedCount === 'number' &&
          Number.isInteger(data.addedCount) &&
          data.addedCount >= 0
        ) {
          setAddedCount(data.addedCount)
        }
      }
    } catch (error) {
      console.error('Unable to load saved leads:', error)
    } finally {
      setLoaded(true)
    }
  }, [])

  // SAVE LEADS WHENEVER THEY CHANGE
  useEffect(() => {
    if (!loaded) return

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          leads,
          addedCount,
        })
      )
    } catch (error) {
      console.error('Unable to save leads:', error)
      setToast('Unable to save leads. Check browser storage.')
    }
  }, [leads, addedCount, loaded])

  const filtered = useMemo(
    () => leads.filter((lead) => matches(lead, filters)),
    [leads, filters]
  )

  const selectedLead =
    leads.find((lead) => lead.id === selectedId) ?? null

  const selectedDuplicates = useMemo(
    () => (selectedLead ? findDuplicateLeads(selectedLead, leads, selectedLead.id) : []),
    [selectedLead, leads]
  )

  const removedCount =
    managedLeads.length + addedCount - leads.length

  const unassignedAdded = leads.filter(
    (l) => l.id.startsWith('LD-25') && !l.owner
  ).length

  const qualifiedDelta =
    leads.filter((l) => l.status === 'Qualified').length -
    managedLeads.filter((l) => l.status === 'Qualified').length

  const summary: Kpi[] = [
    {
      id: 'total',
      label: 'Total Leads',
      value: (
        leadSummary.total + addedCount - removedCount
      ).toLocaleString('en-US'),
      delta: 12.4,
      deltaLabel: 'vs last quarter',
      icon: 'users',
      tone: 'indigo',
    },
    {
      id: 'new',
      label: 'New Leads',
      value: (leadSummary.newLeads + addedCount).toLocaleString('en-US'),
      delta: 21.3,
      deltaLabel: 'captured in last 30 days',
      icon: 'sparkles',
      tone: 'teal',
    },
    {
      id: 'qualified',
      label: 'Qualified Leads',
      value: (
        leadSummary.qualified + qualifiedDelta
      ).toLocaleString('en-US'),
      delta: 9.1,
      deltaLabel: '66.1% qualification rate',
      icon: 'badge-check',
      tone: 'success',
    },
    {
      id: 'unassigned',
      label: 'Unassigned Leads',
      value: (
        leadSummary.unassigned + unassignedAdded
      ).toLocaleString('en-US'),
      delta: -8.0,
      deltaLabel: 'awaiting rep assignment',
      icon: 'user-x',
      tone: 'warning',
      invertDelta: true,
    },
  ]

  const showToast = (message: string) => {
    setToast(message)

    window.setTimeout(() => {
      setToast((current) =>
        current === message ? null : current
      )
    }, 4000)
  }

  const buildManagedLead = (id: string, input: NewLeadInput): ManagedLead => {
    const { score, priority } = scoreLead(input)

    const territory =
      locations.find((l) => l.label === input.location)?.territory ??
      'Northeast'

    const base = {
      id,
      name: input.name,
      title: input.title || 'Contact',
      organization: input.organization,
      email: input.email,
      phone: input.phone,
      organizationType: input.organizationType,
      productInterest: input.productInterest,
      location: input.location,
      territory,
      source: input.source,
      aiScore: score,
      priority,
      status: 'New' as LeadStatus,
      potentialValue:
        Math.round((score * 9_000) / 10_000) * 10_000,
      lastActivity: 'Just now',
      createdAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      owner: null,
    }

    return {
      ...base,
      activities: buildActivities(base),
    }
  }

  // ADD NEW LEAD
  const handleAdd = (input: NewLeadInput) => {
    const lead = buildManagedLead(`LD-${25001 + addedCount}`, input)

    setLeads((current) => [lead, ...current])
    setAddedCount((n) => n + 1)
    setFilters(emptyFilters)
    setHighlightId(lead.id)

    showToast(
      `${lead.name} added with an AI score of ${lead.aiScore} (${lead.priority} priority).`
    )
  }

  // MERGE NEW SUBMISSION INTO AN EXISTING LEAD
  const handleMergeIncoming = (existingLead: ManagedLead, input: NewLeadInput) => {
    const incomingLead = buildManagedLead(existingLead.id, input)
    const merged = mergeLeadRecords(
      existingLead,
      incomingLead,
      'Merged duplicate submission'
    )

    setLeads((current) =>
      current.map((l) => (l.id === existingLead.id ? merged : l))
    )
    setFilters(emptyFilters)
    setHighlightId(merged.id)

    showToast(
      `Merged submission into ${merged.id} (${merged.name}) with AI score ${merged.aiScore}.`
    )
  }

  // MERGE TWO EXISTING LEADS (REQUIRES USER CONFIRMATION IN DRAWER)
  const handleMergeExisting = (primaryId: string, duplicateId: string) => {
    const primary = leads.find((l) => l.id === primaryId)
    const duplicate = leads.find((l) => l.id === duplicateId)
    if (!primary || !duplicate || primary.id === duplicate.id) return

    const merged = mergeLeadRecords(
      primary,
      duplicate,
      `Merged duplicate lead ${duplicate.id}`
    )

    setLeads((current) =>
      current
        .filter((l) => l.id !== duplicateId)
        .map((l) => (l.id === primaryId ? merged : l))
    )
    if (selectedId === duplicateId) {
      setSelectedId(primaryId)
    }
    setHighlightId(primaryId)

    showToast(
      `Merged ${duplicate.id} into original lead ${primary.id} (${merged.name}).`
    )
  }

  // DELETE LEAD
  const handleRemove = (lead: ManagedLead) => {
    setLeads((current) =>
      current.filter((l) => l.id !== lead.id)
    )

    if (selectedId === lead.id) {
      setSelectedId(null)
    }

    showToast(`${lead.name} was removed from the list.`)
  }

  // CHANGE LEAD STATUS
  const handleStatusChange = (
    lead: ManagedLead,
    status: LeadStatus
  ) => {
    setLeads((current) =>
      current.map((l) =>
        l.id === lead.id
          ? {
              ...l,
              status,
              lastActivity: 'Just now',
              activities: [
                {
                  id: `${l.id}-status-${Date.now()}`,
                  type: 'status',
                  title: `Status changed to ${status}`,
                  detail: `Previously ${l.status}.`,
                  time: 'Just now',
                  actor: 'Jordan Ellis',
                },
                ...l.activities,
              ],
            }
          : l
      )
    )

    showToast(`${lead.name} status updated to ${status}.`)
  }

  // EXPORT LEADS TO CSV
  const handleExport = () => {
    if (leads.length === 0) {
      showToast('There are no leads to export.')
      return
    }

    const headers = [
      'Lead ID',
      'Name',
      'Organization',
      'Email',
      'Phone',
      'Organization Type',
      'Product Interest',
      'Location',
      'Territory',
      'Source',
      'AI Score',
      'Priority',
      'Status',
      'Potential Value',
      'Owner',
      'Created At',
    ]

    const escapeCSV = (value: unknown) =>
      `"${String(value ?? '').replace(/"/g, '""')}"`

    const rows = leads.map((lead) => [
      lead.id,
      lead.name,
      lead.organization,
      lead.email,
      lead.phone,
      lead.organizationType,
      lead.productInterest,
      lead.location,
      lead.territory,
      lead.source,
      lead.aiScore,
      lead.priority,
      lead.status,
      lead.potentialValue,
      lead.owner,
      lead.createdAt,
    ])

    const csv = [
      headers.map(escapeCSV).join(','),
      ...rows.map((row) =>
        row.map(escapeCSV).join(',')
      ),
    ].join('\r\n')

    const blob = new Blob(['\uFEFF' + csv], {
      type: 'text/csv;charset=utf-8;',
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'pharmalead-leads.csv'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    URL.revokeObjectURL(url)

    showToast(`${leads.length} leads exported successfully.`)
  }

  const closeDrawer = useCallback(
    () => setSelectedId(null),
    []
  )

  return (
    <>
      <PageHeader
        title="Lead Management"
        description="Capture, organize and manage pharmaceutical business opportunities."
        actions={
          <>
            <Button variant="outline" onClick={handleExport}>
              <Download aria-hidden="true" />
              Export
            </Button>

            <Button onClick={() => setAddOpen(true)}>
              <Plus aria-hidden="true" />
              Add lead
            </Button>
          </>
        }
      />

      {!loaded && (
        <div className="mb-4 rounded-lg border border-border bg-card p-3 text-sm text-muted-foreground">
          Loading saved lead data...
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summary.map((kpi) => (
          <KpiCard key={kpi.id} kpi={kpi} />
        ))}
      </div>

      <section
        className="mt-6 flex flex-col rounded-xl border border-border bg-card shadow-[0_1px_2px_0_rgb(16_24_40/0.04)]"
        aria-labelledby="all-leads-heading"
      >
        <header className="px-5 pt-5 pb-4">
          <h2
            id="all-leads-heading"
            className="text-[15px] font-semibold"
          >
            All Leads
          </h2>

          <p className="mt-0.5 text-sm text-muted-foreground">
            Click any lead to view contact details, AI score and activity history.
          </p>
        </header>

        <LeadFilters
          value={filters}
          onChange={setFilters}
          resultCount={filtered.length}
          totalCount={leads.length}
        />

        <ManagedLeadsTable
          key={JSON.stringify(filters)}
          leads={filtered}
          onSelect={(lead) => setSelectedId(lead.id)}
          onRemove={handleRemove}
          highlightId={highlightId}
        />
      </section>

      <AddLeadDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        onSubmit={handleAdd}
        existingLeads={leads}
        onMergeDuplicate={handleMergeIncoming}
      />

      <LeadDetailsDrawer
        lead={selectedLead}
        onClose={closeDrawer}
        onStatusChange={handleStatusChange}
        duplicateMatches={selectedDuplicates}
        onMergeDuplicate={handleMergeExisting}
      />

      {toast && (
        <div
          role="status"
          className="fixed right-6 bottom-6 z-50 flex max-w-sm items-start gap-3 rounded-xl border border-border bg-card p-4 shadow-xl animate-in fade-in slide-in-from-bottom-2"
        >
          <CheckCircle2
            className="mt-0.5 size-5 shrink-0 text-success"
            aria-hidden="true"
          />

          <p className="text-sm">{toast}</p>

          <button
            type="button"
            onClick={() => setToast(null)}
            className="rounded p-0.5 text-muted-foreground hover:text-foreground"
            aria-label="Dismiss notification"
          >
            <X className="size-4" />
          </button>
        </div>
      )}
    </>
  )
}
