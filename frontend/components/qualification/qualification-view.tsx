
'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/shared/card'
import { KpiCard } from '@/components/dashboard/kpi-card'
import { cn } from '@/lib/utils'
import type { Kpi } from '@/lib/mock-data'

import {
  qualifiedLeads,
  qualifyManagedLead,
  reanalyze,
  type PotentialTier,
  type QualifiedLead,
} from '@/lib/qualification'

import type { ManagedLead } from '@/lib/lead-management-data'

import { AiRecommendations } from './ai-recommendations'
import { AnalysisPanel } from './analysis-panel'
import { ModelWeightsPanel } from './model-weights-panel'
import { QualificationOverviewChart } from './qualification-overview-chart'
import {
  ScoringTable,
  type SortDirection,
  type TierFilter,
} from './scoring-table'

const STORAGE_KEY = 'pharmalead-managed-leads'
const ANALYSIS_DELAY_MS = 1100

// Read leads saved by Lead Management.
function loadSavedLeads(): ManagedLead[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)

    if (!saved) {
      return []
    }

    const parsed: unknown = JSON.parse(saved)

    let records: unknown[] = []

    // Support a plain array of leads.
    if (Array.isArray(parsed)) {
      records = parsed
    }
    // Support an object containing { leads, addedCount }.
    else if (
      parsed !== null &&
      typeof parsed === 'object' &&
      'leads' in parsed &&
      Array.isArray(parsed.leads)
    ) {
      records = parsed.leads
    }

    // Validate records safely before treating them as ManagedLead.
    return records.filter((lead): lead is ManagedLead => {
      if (lead === null || typeof lead !== 'object') {
        return false
      }

      const candidate = lead as Partial<ManagedLead>

      return (
        typeof candidate.id === 'string' &&
        typeof candidate.name === 'string' &&
        typeof candidate.organization === 'string' &&
        typeof candidate.organizationType === 'string' &&
        typeof candidate.productInterest === 'string' &&
        typeof candidate.territory === 'string' &&
        typeof candidate.location === 'string' &&
        typeof candidate.status === 'string' &&
        typeof candidate.potentialValue === 'number'
      )
    })
  } catch (error) {
    console.error('Could not load saved leads:', error)
    return []
  }
}

// Convert Lead Management records into qualification records.
function buildQualifiedLeads(savedLeads: ManagedLead[]): QualifiedLead[] {
  return savedLeads.map((lead) => qualifyManagedLead(lead))
}

export function QualificationView() {
  const [leads, setLeads] = useState<QualifiedLead[]>(qualifiedLeads)

  const [query, setQuery] = useState('')
  const [tier, setTier] = useState<TierFilter>('All')
  const [sort, setSort] = useState<SortDirection>('desc')

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [analyzingIds, setAnalyzingIds] = useState<Set<string>>(new Set())
  const [completed, setCompleted] = useState<Set<string>>(new Set())
  const [message, setMessage] = useState('')

  // Load saved Lead Management records when the page opens.
  useEffect(() => {
    const syncSavedLeads = () => {
      const savedLeads = loadSavedLeads()

      if (savedLeads.length > 0) {
        setLeads(buildQualifiedLeads(savedLeads))
      } else {
        setLeads(qualifiedLeads)
      }
    }

    syncSavedLeads()

    // Listen for changes from other browser tabs.
    window.addEventListener('storage', syncSavedLeads)

    return () => {
      window.removeEventListener('storage', syncSavedLeads)
    }
  }, [])

  // Search, filter and sort leads.
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()

    return leads
      .filter((lead) => tier === 'All' || lead.tier === tier)
      .filter(
        (lead) =>
          !q ||
          lead.name.toLowerCase().includes(q) ||
          lead.organization.toLowerCase().includes(q) ||
          lead.productInterest.toLowerCase().includes(q),
      )
      .sort((a, b) =>
        sort === 'desc' ? b.score - a.score : a.score - b.score,
      )
  }, [leads, query, tier, sort])

  // Calculate KPI values from actual qualified leads.
  const highCount = leads.filter((lead) => lead.tier === 'High').length
  const mediumCount = leads.filter((lead) => lead.tier === 'Medium').length
  const lowCount = leads.filter((lead) => lead.tier === 'Low').length
  const totalCount = leads.length

  const percentage = (count: number) =>
    totalCount > 0
      ? `${((count / totalCount) * 100).toFixed(1)}% of saved leads`
      : '0% of saved leads'

  const kpis: Kpi[] = [
    {
      id: 'analyzed',
      label: 'Total Analyzed Leads',
      value: totalCount.toLocaleString(),
      delta: 0,
      deltaLabel: 'of saved leads',
      icon: 'brain',
      tone: 'indigo',
    },
    {
      id: 'high',
      label: 'High Potential',
      value: highCount.toLocaleString(),
      delta: 0,
      deltaLabel: percentage(highCount),
      icon: 'flame',
      tone: 'teal',
    },
    {
      id: 'medium',
      label: 'Medium Potential',
      value: mediumCount.toLocaleString(),
      delta: 0,
      deltaLabel: percentage(mediumCount),
      icon: 'trending-up',
      tone: 'warning',
    },
    {
      id: 'low',
      label: 'Low Potential',
      value: lowCount.toLocaleString(),
      delta: 0,
      deltaLabel: percentage(lowCount),
      icon: 'gauge',
      tone: 'danger',
      invertDelta: true,
    },
  ]

  const averageScore = visible.length
    ? Math.round(
        visible.reduce((sum, lead) => sum + lead.score, 0) / visible.length,
      )
    : 0

  const selected = leads.find((lead) => lead.id === selectedId) ?? null

  // Re-analyze selected or filtered leads.
  const runAnalysis = useCallback((targets: QualifiedLead[]) => {
    if (targets.length === 0) return

    const ids = targets.map((target) => target.id)

    setAnalyzingIds((previous) => new Set([...previous, ...ids]))

    setMessage(
      targets.length === 1
        ? `Re-analyzing ${targets[0].name}...`
        : `Re-analyzing ${targets.length} leads...`,
    )

    setTimeout(() => {
      let summary = ''

      setLeads((previous) =>
        previous.map((lead) => {
          if (!ids.includes(lead.id)) return lead

          const next = reanalyze(lead)

          if (targets.length === 1) {
            const difference = next.score - lead.score

            summary = `${lead.name} re-scored at ${next.score} (${
              difference === 0
                ? 'no change'
                : `${difference > 0 ? '+' : ''}${difference} pts`
            }).`
          }

          return next
        }),
      )

      setAnalyzingIds((previous) => {
        const next = new Set(previous)
        ids.forEach((id) => next.delete(id))
        return next
      })

      setMessage(
        summary ||
          `${targets.length} leads re-analyzed with updated simulated engagement data.`,
      )
    }, ANALYSIS_DELAY_MS)
  }, [])

  // Toggle recommendation completion.
  const toggleRecommendation = useCallback((id: string) => {
    setCompleted((previous) => {
      const next = new Set(previous)

      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }

      return next
    })
  }, [])

  const closePanel = useCallback(() => {
    setSelectedId(null)
  }, [])

  const openLead = useCallback((lead: QualifiedLead) => {
    setSelectedId(lead.id)
  }, [])

  const bulkAnalyzing = analyzingIds.size > 1

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="AI Lead Qualification"
        description="Intelligent lead scoring, segmentation and business potential analysis."
        actions={
          <Button
            onClick={() => runAnalysis(visible)}
            disabled={analyzingIds.size > 0 || visible.length === 0}
          >
            <RefreshCw
              className={cn(
                'size-4',
                analyzingIds.size > 0 && 'animate-spin',
              )}
              aria-hidden="true"
            />

            {bulkAnalyzing
              ? 'Re-analyzing...'
              : `Re-analyze ${
                  tier === 'All' && !query ? 'all' : 'filtered'
                }`}
          </Button>
        }
      />

      <p className="sr-only" role="status" aria-live="polite">
        {message}
      </p>

      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <KpiCard key={kpi.id} kpi={kpi} />
        ))}
      </div>

      {/* Qualification chart and scoring model */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <QualificationOverviewChart
            selected={tier === 'All' ? null : tier}
            onSelect={(selectedTier: PotentialTier | null) =>
              setTier(selectedTier ?? 'All')
            }
          />
        </div>

        <ModelWeightsPanel
          averageScore={averageScore}
          sampleSize={visible.length}
        />
      </div>

      {/* Scoring table */}
      <ScoringTable
        leads={visible}
        total={leads.length}
        query={query}
        onQueryChange={setQuery}
        tier={tier}
        onTierChange={setTier}
        sort={sort}
        onToggleSort={() =>
          setSort((current) => (current === 'desc' ? 'asc' : 'desc'))
        }
        selectedId={selectedId}
        analyzingIds={analyzingIds}
        onSelect={openLead}
        onReanalyze={(lead) => runAnalysis([lead])}
      />

      {/* AI recommendations */}
      <AiRecommendations
        leads={leads}
        completed={completed}
        onToggle={toggleRecommendation}
        onOpenLead={openLead}
      />

      {/* Lead analysis panel */}
      <AnalysisPanel
        lead={selected}
        analyzing={selected ? analyzingIds.has(selected.id) : false}
        completed={completed}
        onToggleRecommendation={toggleRecommendation}
        onReanalyze={(lead) => runAnalysis([lead])}
        onClose={closePanel}
      />

      {/* Status notification */}
      {message && analyzingIds.size === 0 && (
        <div className="fixed right-6 bottom-6 z-[60] flex max-w-sm items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm shadow-lg animate-in fade-in slide-in-from-bottom-2">
          <RefreshCw
            className="size-4 shrink-0 text-teal"
            aria-hidden="true"
          />

          <span>{message}</span>

          <button
            type="button"
            onClick={() => setMessage('')}
            className="ml-1 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  )
}
