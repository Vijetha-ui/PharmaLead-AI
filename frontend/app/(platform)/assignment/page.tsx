
'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Users,
  UserCheck,
  Clock,
  Target,
  CheckCircle2,
  ArrowUpRight,
  Zap,
  X,
  Search,
  Award,
  Activity as ActivityIcon,
  ChevronDown,
  MapPin,
} from 'lucide-react'

import type { ManagedLead, Activity } from '@/lib/lead-management-data'

const LEADS_KEY = 'pharmalead-managed-leads'
const ASSIGNMENTS_KEY = 'pharmalead-assignments'
const REPS_KEY = 'pharmalead-representatives'

type Rep = {
  id: number
  name: string
  initials: string
  territory: string
  expertise: string[]
  workload: number
  capacity: number
  performance: number
  available: boolean
}

type Assignment = {
  id: number
  leadId: string
  lead: string
  organization: string
  representative: string
  territory: string
  match: number
  date: string
  status: string
}

type MatchResult = {
  total: number
  territory: number
  expertise: number
  workload: number
  performance: number
}

type RankedRep = Rep & {
  match: MatchResult
}

const initialReps: Rep[] = [
  {
    id: 1,
    name: 'Ananya Rao',
    initials: 'AR',
    territory: 'Northeast',
    expertise: ['Oncology', 'Neurology'],
    workload: 5,
    capacity: 10,
    performance: 96,
    available: true,
  },
  {
    id: 2,
    name: 'Vikram Shetty',
    initials: 'VS',
    territory: 'Pacific NW',
    expertise: ['Cardiology', 'Respiratory'],
    workload: 4,
    capacity: 10,
    performance: 91,
    available: true,
  },
  {
    id: 3,
    name: 'Priya Nair',
    initials: 'PN',
    territory: 'Midwest',
    expertise: ['Diagnostics', 'Oncology'],
    workload: 7,
    capacity: 10,
    performance: 89,
    available: true,
  },
  {
    id: 4,
    name: 'Rahul Menon',
    initials: 'RM',
    territory: 'Southeast',
    expertise: ['Vaccines', 'Cardiology'],
    workload: 3,
    capacity: 10,
    performance: 93,
    available: true,
  },
  {
    id: 5,
    name: 'Sneha Kulkarni',
    initials: 'SK',
    territory: 'West',
    expertise: ['Oncology', 'Biosimilars'],
    workload: 8,
    capacity: 10,
    performance: 95,
    available: true,
  },
  {
    id: 6,
    name: 'Arjun Pai',
    initials: 'AP',
    territory: 'Southwest',
    expertise: ['Endocrinology', 'Neurology'],
    workload: 2,
    capacity: 10,
    performance: 86,
    available: true,
  },
]

function productCategory(product: string): string {
  const categories: Record<string, string> = {
    'Oncoral IV': 'Oncology',
    'Cardiovex 20mg': 'Cardiology',
    'Immunexa Biosimilar': 'Biosimilars',
    'Glucavia XR': 'Endocrinology',
    'Respiron Inhaler': 'Respiratory',
    'Neurazen ER': 'Neurology',
  }

  return categories[product] ?? 'General'
}

function calculateMatch(rep: Rep, lead: ManagedLead): MatchResult {
  const territoryScore =
    rep.territory.toLowerCase() === lead.territory.toLowerCase()
      ? 100
      : 35

  const category = productCategory(lead.productInterest)

  const expertiseScore = rep.expertise.some(
    (item) => item.toLowerCase() === category.toLowerCase(),
  )
    ? 100
    : 25

  const workloadScore =
    rep.capacity > 0
      ? Math.max(
          0,
          ((rep.capacity - rep.workload) / rep.capacity) * 100,
        )
      : 0

  const performanceScore = rep.performance

  const total =
    territoryScore * 0.3 +
    expertiseScore * 0.3 +
    workloadScore * 0.2 +
    performanceScore * 0.2

  return {
    total: Math.round(total),
    territory: territoryScore,
    expertise: expertiseScore,
    workload: Math.round(workloadScore),
    performance: performanceScore,
  }
}

function readSavedLeads(): ManagedLead[] {
  try {
    const raw = localStorage.getItem(LEADS_KEY)
    if (!raw) return []

    const parsed: unknown = JSON.parse(raw)

    if (Array.isArray(parsed)) {
      return parsed as ManagedLead[]
    }

    if (
      parsed !== null &&
      typeof parsed === 'object' &&
      'leads' in parsed &&
      Array.isArray(parsed.leads)
    ) {
      return parsed.leads as ManagedLead[]
    }

    return []
  } catch (error) {
    console.error('Unable to read saved leads:', error)
    return []
  }
}

function writeSavedLeads(leads: ManagedLead[]) {
  try {
    const raw = localStorage.getItem(LEADS_KEY)

    if (!raw) {
      localStorage.setItem(LEADS_KEY, JSON.stringify(leads))
      return
    }

    const parsed: unknown = JSON.parse(raw)

    if (
      parsed !== null &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed) &&
      'leads' in parsed
    ) {
      localStorage.setItem(
        LEADS_KEY,
        JSON.stringify({
          ...parsed,
          leads,
        }),
      )
    } else {
      localStorage.setItem(LEADS_KEY, JSON.stringify(leads))
    }
  } catch (error) {
    console.error('Unable to save lead assignments:', error)
    throw error
  }
}

function readAssignments(): Assignment[] {
  try {
    const raw = localStorage.getItem(ASSIGNMENTS_KEY)
    return raw ? JSON.parse(raw) as Assignment[] : []
  } catch {
    return []
  }
}

function readRepresentatives(): Rep[] {
  try {
    const raw = localStorage.getItem(REPS_KEY)
    return raw ? JSON.parse(raw) as Rep[] : initialReps
  } catch {
    return initialReps
  }
}

export default function AssignmentPage() {
  const [leads, setLeads] = useState<ManagedLead[]>([])
  const [reps, setReps] = useState<Rep[]>(initialReps)
  const [history, setHistory] = useState<Assignment[]>([])

  const [selectedLeadId, setSelectedLeadId] = useState('')
  const [selectedRepId, setSelectedRepId] = useState<number | null>(null)

  const [showModal, setShowModal] = useState(false)
  const [search, setSearch] = useState('')
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')
  const [loaded, setLoaded] = useState(false)

  // Load persistent data.
  useEffect(() => {
    const loadData = () => {
      const savedLeads = readSavedLeads()

      setLeads(savedLeads)
      setReps(readRepresentatives())
      setHistory(readAssignments())

      setSelectedLeadId((current) => {
        if (
          current &&
          savedLeads.some(
            (lead) => lead.id === current && !lead.owner,
          )
        ) {
          return current
        }

        return savedLeads.find((lead) => !lead.owner)?.id ?? ''
      })

      setLoaded(true)
    }

    loadData()

    window.addEventListener('storage', loadData)

    return () => {
      window.removeEventListener('storage', loadData)
    }
  }, [])

  const pendingLeads = useMemo(
    () => leads.filter((lead) => !lead.owner),
    [leads],
  )

  const assignedLeads = useMemo(
    () => leads.filter((lead) => Boolean(lead.owner)),
    [leads],
  )

  const selectedLead =
    pendingLeads.find((lead) => lead.id === selectedLeadId) ??
    pendingLeads[0]

  // Rank representatives for the selected lead.
  const rankedReps: RankedRep[] = useMemo(() => {
    if (!selectedLead) return []

    return reps
      .map((rep) => ({
        ...rep,
        match: calculateMatch(rep, selectedLead),
      }))
      .sort((a, b) => b.match.total - a.match.total)
  }, [reps, selectedLead])

  const bestMatch = rankedReps.find((rep) => rep.available)

  const chosenRep = rankedReps.find(
    (rep) => rep.id === selectedRepId,
  )

  const filteredHistory = history.filter(
    (item) =>
      item.lead.toLowerCase().includes(search.toLowerCase()) ||
      item.organization.toLowerCase().includes(search.toLowerCase()) ||
      item.representative.toLowerCase().includes(search.toLowerCase()),
  )

  // Confirm assignment, update owner and status, and create activities.
  const confirmAssignment = useCallback(() => {
    if (!selectedLead || !chosenRep || !chosenRep.available) return

    if (chosenRep.workload >= chosenRep.capacity) {
      setError('This representative has reached maximum capacity.')
      return
    }

    try {
      const now = new Date()
      const timestamp = now.toLocaleString()

      const assignmentActivity: Activity = {
        id: `${selectedLead.id}-assignment-${Date.now()}`,
        type: 'assignment',
        title: `Assigned to ${chosenRep.name}`,
        detail: `Smart Assignment matched ${selectedLead.territory} territory coverage. AI match score: ${chosenRep.match.total}%.`,
        time: timestamp,
        actor: 'Smart Assignment',
      }

      const statusActivity: Activity = {
        id: `${selectedLead.id}-status-${Date.now()}`,
        type: 'status',
        title: 'Lead status changed to Contacted',
        detail: `Lead assigned to ${chosenRep.name}.`,
        time: timestamp,
        actor: 'Smart Assignment',
      }

      const updatedLeads: ManagedLead[] = leads.map((lead) =>
        lead.id === selectedLead.id
          ? {
              ...lead,
              owner: chosenRep.name,
              status: 'Contacted',
              lastActivity: 'Just now',
              activities: [
                statusActivity,
                assignmentActivity,
                ...(lead.activities ?? []),
              ],
            }
          : lead,
      )

      const updatedReps = reps.map((rep) =>
        rep.id === chosenRep.id
          ? {
              ...rep,
              workload: Math.min(rep.capacity, rep.workload + 1),
            }
          : rep,
      )

      const record: Assignment = {
        id: Date.now(),
        leadId: selectedLead.id,
        lead: selectedLead.name,
        organization: selectedLead.organization,
        representative: chosenRep.name,
        territory: selectedLead.territory,
        match: chosenRep.match.total,
        date: now.toLocaleDateString(),
        status: 'Assigned',
      }

      const updatedHistory = [record, ...history]

      // Save all updated information.
      writeSavedLeads(updatedLeads)

      localStorage.setItem(
        REPS_KEY,
        JSON.stringify(updatedReps),
      )

      localStorage.setItem(
        ASSIGNMENTS_KEY,
        JSON.stringify(updatedHistory),
      )

      setLeads(updatedLeads)
      setReps(updatedReps)
      setHistory(updatedHistory)

      setSelectedRepId(null)
      setShowModal(false)

      const nextLead = updatedLeads.find((lead) => !lead.owner)
      setSelectedLeadId(nextLead?.id ?? '')

      setSuccess(
        `${selectedLead.organization} assigned to ${chosenRep.name}. Status updated to Contacted.`,
      )

      setError('')
    } catch (err) {
      console.error(err)
      setError('Assignment could not be saved. Please try again.')
    }
  }, [selectedLead, chosenRep, leads, reps, history])

  const kpis = [
    {
      title: 'Pending Assignments',
      value: pendingLeads.length,
      subtitle: 'Unassigned saved leads',
      icon: Clock,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
    },
    {
      title: 'Assigned Leads',
      value: assignedLeads.length,
      subtitle: 'Saved assignments',
      icon: UserCheck,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
    {
      title: 'Available Representatives',
      value: reps.filter(
        (rep) => rep.available && rep.workload < rep.capacity,
      ).length,
      subtitle: 'Eligible representatives',
      icon: Users,
      color: 'text-indigo-600',
      bg: 'bg-indigo-50',
    },
    {
      title: 'Average Assignment Match',
      value: history.length
        ? `${Math.round(
            history.reduce((sum, item) => sum + item.match, 0) /
              history.length,
          )}%`
        : '—',
      subtitle: 'Across confirmed assignments',
      icon: ActivityIcon,
      color: 'text-cyan-600',
      bg: 'bg-cyan-50',
    },
  ]

  if (!loaded) {
    return (
      <div className="p-8 text-center text-sm text-slate-500">
        Loading saved leads and representatives...
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Smart Assignment
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Intelligently route pharmaceutical opportunities to the right sales representative.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-full bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700">
          <Zap size={16} />
          Matching Engine Active
        </div>
      </div>

      {/* Notifications */}
      {success && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <span className="flex items-center gap-2">
            <CheckCircle2 size={18} />
            {success}
          </span>

          <button onClick={() => setSuccess('')}>
            <X size={18} />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}

          <button onClick={() => setError('')}>
            <X size={18} />
          </button>
        </div>
      )}

      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((item) => {
          const Icon = item.icon

          return (
            <div
              key={item.title}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  {item.title}
                </p>

                <div className={`rounded-lg p-2 ${item.bg} ${item.color}`}>
                  <Icon size={19} />
                </div>
              </div>

              <p className="mt-4 text-3xl font-bold text-slate-900">
                {item.value}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                {item.subtitle}
              </p>
            </div>
          )
        })}
      </div>

      {/* Lead selection */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5">
          <h2 className="font-semibold text-slate-900">
            Select Opportunity
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Select an unassigned lead from Lead Management.
          </p>
        </div>

        {pendingLeads.length === 0 ? (
          <div className="rounded-lg bg-emerald-50 p-5 text-center text-sm text-emerald-800">
            No unassigned leads found. Add a lead in Lead Management to begin.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-500">
                  SELECT LEAD
                </label>

                <div className="relative">
                  <select
                    value={selectedLead?.id ?? ''}
                    onChange={(event) => {
                      setSelectedLeadId(event.target.value)
                      setSelectedRepId(null)
                    }}
                    className="w-full appearance-none rounded-lg border border-slate-300 bg-white p-3 pr-10 text-sm text-slate-800 outline-none focus:border-indigo-500"
                  >
                    {pendingLeads.map((lead) => (
                      <option key={lead.id} value={lead.id}>
                        {lead.organization} ({lead.id})
                      </option>
                    ))}
                  </select>

                  <ChevronDown
                    className="pointer-events-none absolute right-3 top-3.5 text-slate-400"
                    size={17}
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-500">
                  QUALIFICATION SCORE
                </label>

                <div className="flex items-center gap-3 rounded-lg bg-indigo-50 p-3">
                  <Target className="text-indigo-600" size={20} />

                  <span className="font-bold text-indigo-700">
                    {selectedLead?.aiScore ?? '--'}/100
                  </span>

                  <span className="text-xs text-indigo-600">
                    {selectedLead?.priority ?? 'No'} Priority
                  </span>
                </div>
              </div>
            </div>

            {selectedLead && (
              <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ['Contact', selectedLead.name],
                  ['Organization', selectedLead.organization],
                  ['Product Interest', selectedLead.productInterest],
                  ['Territory', selectedLead.territory],
                ].map(([label, value]) => (
                  <div key={label}>
                    <p className="text-xs text-slate-500">{label}</p>

                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {value}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {/* Representative matching */}
      {selectedLead && (
        <>
          <section className="space-y-4">
            <div>
              <h2 className="font-semibold text-slate-900">
                AI Representative Matching
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Representatives ranked by territory, product expertise, availability and performance.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {rankedReps.map((rep) => {
                const isBest = rep.id === bestMatch?.id
                const isSelected = rep.id === selectedRepId
                const isFull = rep.workload >= rep.capacity

                return (
                  <div
                    key={rep.id}
                    className={`rounded-xl border bg-white p-5 shadow-sm transition ${
                      isSelected
                        ? 'border-indigo-500 ring-2 ring-indigo-100'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700">
                          {rep.initials}
                        </div>

                        <div>
                          <h3 className="font-semibold text-slate-900">
                            {rep.name}
                          </h3>

                          <p className="flex items-center gap-1 text-xs text-slate-500">
                            <MapPin size={12} />
                            {rep.territory} Territory
                          </p>
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="text-2xl font-bold text-indigo-700">
                          {rep.match.total}%
                        </p>

                        <p className="text-xs text-slate-500">
                          AI Match
                        </p>
                      </div>
                    </div>

                    {isBest && (
                      <div className="mt-4 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                        <Award size={14} />
                        Best Match
                      </div>
                    )}

                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all"
                        style={{ width: `${rep.match.total}%` }}
                      />
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-slate-500">
                          Specialization
                        </p>

                        <p className="mt-1 font-medium text-slate-800">
                          {rep.expertise.join(', ')}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Workload
                        </p>

                        <p className="mt-1 font-medium text-slate-800">
                          {rep.workload}/{rep.capacity} leads
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Performance
                        </p>

                        <p className="mt-1 font-medium text-slate-800">
                          {rep.performance}/100
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Availability
                        </p>

                        <p
                          className={`mt-1 font-medium ${
                            rep.available && !isFull
                              ? 'text-emerald-600'
                              : 'text-red-600'
                          }`}
                        >
                          {rep.available && !isFull
                            ? 'Available'
                            : 'Unavailable'}
                        </p>
                      </div>
                    </div>

                    <button
                      disabled={!rep.available || isFull}
                      onClick={() => setSelectedRepId(rep.id)}
                      className={`mt-5 w-full rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                        isSelected
                          ? 'bg-indigo-700 text-white'
                          : 'border border-slate-300 text-slate-700 hover:bg-slate-50'
                      } disabled:cursor-not-allowed disabled:opacity-40`}
                    >
                      {isSelected
                        ? 'Selected Representative'
                        : 'Select Representative'}
                    </button>
                  </div>
                )
              })}
            </div>
          </section>

          {/* Explainable AI recommendation */}
          {bestMatch && (
            <section className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-5">
              <div className="flex items-center gap-2">
                <Zap className="text-indigo-600" size={20} />

                <h2 className="font-semibold text-slate-900">
                  Explainable AI Recommendation
                </h2>
              </div>

              <p className="mt-3 text-sm leading-6 text-slate-600">
                <strong className="text-slate-900">
                  {bestMatch.name}
                </strong>{' '}
                is currently the highest-ranked eligible representative for{' '}
                <strong className="text-slate-900">
                  {selectedLead.organization}
                </strong>
                . The calculated match is {bestMatch.match.total}%.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
                {[
                  ['Territory', bestMatch.match.territory, '30% weight'],
                  ['Expertise', bestMatch.match.expertise, '30% weight'],
                  ['Workload', bestMatch.match.workload, '20% weight'],
                  ['Performance', bestMatch.match.performance, '20% weight'],
                ].map(([label, value, weight]) => (
                  <div key={label} className="rounded-lg bg-white p-3">
                    <p className="text-xs text-slate-500">{label}</p>

                    <p className="mt-1 text-xl font-bold text-indigo-700">
                      {value}/100
                    </p>

                    <p className="text-xs text-slate-400">{weight}</p>
                  </div>
                ))}
              </div>

              <p className="mt-4 text-xs leading-5 text-slate-500">
                Formula: Territory × 30% + Expertise × 30% + Workload × 20% +
                Performance × 20%. Exact territory and product expertise
                matches receive the highest component scores.
              </p>

              <button
                onClick={() => {
                  setSelectedRepId(bestMatch.id)
                  setShowModal(true)
                }}
                className="mt-5 flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                <CheckCircle2 size={17} />
                Assign to Best Match
                <ArrowUpRight size={16} />
              </button>
            </section>
          )}
        </>
      )}

      {/* Assignment history */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
          <div>
            <h2 className="font-semibold text-slate-900">
              Assignment History
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Recently assigned pharmaceutical opportunities.
            </p>
          </div>

          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-3 text-slate-400"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search assignments..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 sm:w-64"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-4">Lead / Organization</th>
                <th className="px-5 py-4">Representative</th>
                <th className="px-5 py-4">Territory</th>
                <th className="px-5 py-4">Match Score</th>
                <th className="px-5 py-4">Date</th>
                <th className="px-5 py-4">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredHistory.map((item) => (
                <tr key={item.id}>
                  <td className="px-5 py-4">
                    <p className="font-medium text-slate-800">
                      {item.lead}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {item.organization}
                    </p>
                  </td>

                  <td className="px-5 py-4 text-slate-700">
                    {item.representative}
                  </td>

                  <td className="px-5 py-4 text-slate-700">
                    {item.territory}
                  </td>

                  <td className="px-5 py-4 font-semibold text-indigo-700">
                    {item.match}%
                  </td>

                  <td className="px-5 py-4 text-slate-500">
                    {item.date}
                  </td>

                  <td className="px-5 py-4">
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredHistory.length === 0 && (
          <div className="p-8 text-center text-sm text-slate-500">
            No assignment records found. Confirm an assignment to populate this table.
          </div>
        )}
      </section>

      {/* Confirmation modal */}
      {showModal && chosenRep && selectedLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                Confirm Assignment
              </h2>

              <button
                onClick={() => setShowModal(false)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>

            <p className="mt-2 text-sm text-slate-500">
              Review the assignment before confirming.
            </p>

            <div className="mt-5 space-y-4 rounded-xl bg-slate-50 p-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">
                  Lead Organization
                </p>

                <p className="mt-1 font-semibold text-slate-900">
                  {selectedLead.organization}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Representative
                </p>

                <p className="mt-1 font-semibold text-slate-900">
                  {chosenRep.name}
                </p>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">AI Match Score</span>

                <strong className="text-indigo-700">
                  {chosenRep.match.total}%
                </strong>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">Territory</span>
                <strong>{selectedLead.territory}</strong>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">New Lead Status</span>

                <strong className="text-emerald-700">
                  Contacted
                </strong>
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 rounded-lg border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                onClick={confirmAssignment}
                className="flex-1 rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Confirm Assignment
              </button>
            </div>
          </div>
        </div>
      )}

      <p className="text-center text-xs text-slate-400">
        PharmaLead AI · Smart Assignment Engine · Demonstration using sample representative profiles.
      </p>
    </div>
  )
}
