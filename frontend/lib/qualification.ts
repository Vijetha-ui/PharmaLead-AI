
import { managedLeads, type ManagedLead, type OrganizationType } from './lead-management-data'
import type { LeadStatus, Territory } from './mock-data'

export type PotentialTier = 'High' | 'Medium' | 'Low'
export type EngagementLevel = 'Very High' | 'High' | 'Moderate' | 'Low'
export type PurchaseIntent = 'Strong' | 'Moderate' | 'Exploring' | 'Weak'

export type FactorKey =
  | 'organizationType'
  | 'productInterest'
  | 'businessPotential'
  | 'engagement'
  | 'purchaseIntent'
  | 'geographic'

export interface FactorDefinition {
  key: FactorKey
  label: string
  weight: number
  color: string
}

export const factorDefinitions: FactorDefinition[] = [
  { key: 'businessPotential', label: 'Business Potential', weight: 0.25, color: 'var(--primary)' },
  { key: 'productInterest', label: 'Product Interest', weight: 0.2, color: 'var(--teal)' },
  { key: 'organizationType', label: 'Organization Type', weight: 0.15, color: 'oklch(0.62 0.17 285)' },
  { key: 'engagement', label: 'Engagement Level', weight: 0.15, color: 'oklch(0.7 0.13 200)' },
  { key: 'purchaseIntent', label: 'Purchase Intent', weight: 0.15, color: 'oklch(0.72 0.15 70)' },
  { key: 'geographic', label: 'Geographic Relevance', weight: 0.1, color: 'oklch(0.6 0.05 260)' },
]

export const tierColors: Record<PotentialTier, string> = {
  High: 'var(--teal)',
  Medium: 'var(--primary)',
  Low: 'oklch(0.72 0.02 260)',
}

export interface EngagementSignals {
  touchpoints30d: number
  meetingsHeld: number
  contentDownloads: number
  sampleRequests: number
  rfpIssued: boolean
  formularyReview: boolean
  daysSinceContact: number
}

export interface FactorResult {
  key: FactorKey
  label: string
  weight: number
  color: string
  score: number
  contribution: number
  reason: string
  sentiment: 'positive' | 'neutral' | 'negative'
}

export interface QualifiedLead {
  id: string
  name: string
  title: string
  organization: string
  organizationType: OrganizationType
  productInterest: string
  territory: Territory
  location: string
  status: LeadStatus
  potentialValue: number
  signals: EngagementSignals
  factors: FactorResult[]
  score: number
  previousScore: number | null
  tier: PotentialTier
  engagementLevel: EngagementLevel
  purchaseIntent: PurchaseIntent
  analyzedAt: Date
}

const orgTypeScore: Record<OrganizationType, { score: number; note: string }> = {
  'Integrated Delivery Network': {
    score: 95,
    note: 'Integrated delivery networks standardize therapies across many facilities, so one win scales system-wide.',
  },
  'Academic Medical Center': {
    score: 90,
    note: 'Academic medical centers shape prescribing through research and teaching, and influence peer institutions.',
  },
  'Hospital System': {
    score: 86,
    note: 'Multi-site hospital systems carry large patient volumes and centralized purchasing.',
  },
  'Cancer Center': {
    score: 82,
    note: 'Dedicated cancer centers have concentrated specialist demand for oncology therapies.',
  },
  'Specialty Pharmacy': {
    score: 72,
    note: 'Specialty pharmacies drive dispensing volume but have limited influence on prescribing decisions.',
  },
  'Specialty Clinic': {
    score: 64,
    note: 'Specialty clinics are highly relevant but smaller in scale than hospital-based accounts.',
  },
  'Group Practice': {
    score: 55,
    note: 'Group practices have a smaller prescriber base and more fragmented decision-making.',
  },
}

const productScore: Record<string, { score: number; note: string }> = {
  'Oncoral IV': {
    score: 94,
    note: 'Oncoral IV is a 2027 launch priority with the highest margin in the portfolio.',
  },
  'Immunexa Biosimilar': {
    score: 88,
    note: 'Immunexa is gaining share quickly as payers push biosimilar substitution.',
  },
  'Cardiovex 20mg': {
    score: 82,
    note: 'Cardiovex has strong outcomes data and a broad cardiology prescriber base.',
  },
  'Glucavia XR': {
    score: 76,
    note: 'Glucavia XR competes in a crowded diabetes market, but has favorable formulary access.',
  },
  'Neurazen ER': {
    score: 70,
    note: 'Neurazen ER serves a niche neurology segment with moderate volume.',
  },
  'Respiron Inhaler': {
    score: 62,
    note: 'Respiron faces generic pressure, which limits long-term revenue per account.',
  },
}

const territoryScore: Record<Territory, number> = {
  Northeast: 94,
  Midwest: 86,
  'Pacific NW': 82,
  West: 76,
  Southeast: 70,
  Southwest: 62,
}

const stageIndex: Record<LeadStatus, number> = {
  New: 0,
  Contacted: 1,
  Qualified: 2,
  Proposal: 3,
  Negotiation: 4,
  Won: 4,
  Stalled: 1,
}

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)))

function deriveSignals(lead: ManagedLead): EngagementSignals {
  const seed = Number(lead.id.replace(/\D/g, '')) || 0
  const stage = stageIndex[lead.status]
  const stalled = lead.status === 'Stalled'

  return {
    touchpoints30d: stalled ? 1 + (seed % 2) : 2 + stage * 2 + (seed % 4),
    meetingsHeld: stage >= 2 ? stage - 1 + (seed % 2) : seed % 2,
    contentDownloads: 1 + (seed % 5),
    sampleRequests: stage >= 2 ? seed % 3 : 0,
    rfpIssued: stage >= 3,
    formularyReview: stage >= 4 || (stage >= 2 && seed % 2 === 0),
    daysSinceContact: stalled ? 24 + (seed % 10) : Math.max(1, 12 - stage * 2 - (seed % 3)),
  }
}

function engagementScore(s: EngagementSignals) {
  return clamp(
    s.touchpoints30d * 5 +
      s.meetingsHeld * 12 +
      s.contentDownloads * 4 +
      20 -
      Math.max(0, s.daysSinceContact - 14) * 2,
  )
}

function intentScore(s: EngagementSignals, status: LeadStatus) {
  return clamp(
    20 +
      (s.rfpIssued ? 30 : 0) +
      (s.formularyReview ? 20 : 0) +
      s.sampleRequests * 6 +
      stageIndex[status] * 5 -
      (status === 'Stalled' ? 15 : 0),
  )
}

export function engagementLevelFor(score: number): EngagementLevel {
  if (score >= 85) return 'Very High'
  if (score >= 70) return 'High'
  if (score >= 50) return 'Moderate'
  return 'Low'
}

export function purchaseIntentFor(score: number): PurchaseIntent {
  if (score >= 80) return 'Strong'
  if (score >= 60) return 'Moderate'
  if (score >= 40) return 'Exploring'
  return 'Weak'
}

export function tierFor(score: number): PotentialTier {
  if (score >= 78) return 'High'
  if (score >= 62) return 'Medium'
  return 'Low'
}

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 2,
})

function sentimentOf(score: number): FactorResult['sentiment'] {
  if (score >= 75) return 'positive'
  if (score >= 55) return 'neutral'
  return 'negative'
}

interface ScoringInput {
  organizationType: OrganizationType
  productInterest: string
  territory: Territory
  status: LeadStatus
  potentialValue: number
  signals: EngagementSignals
}

export function scoreFactors(input: ScoringInput): FactorResult[] {
  const { signals: s } = input

  const org = orgTypeScore[input.organizationType]
  const product = productScore[input.productInterest] ?? {
    score: 65,
    note: 'This product has average strategic priority.',
  }

  const potential = clamp((input.potentialValue / 2_000_000) * 100)
  const engagement = engagementScore(s)
  const intent = intentScore(s, input.status)
  const geo = territoryScore[input.territory]

  const raw: Record<FactorKey, { score: number; reason: string }> = {
    organizationType: {
      score: org.score,
      reason: org.note,
    },

    productInterest: {
      score: product.score,
      reason: product.note,
    },

    businessPotential: {
      score: potential,
      reason:
        potential >= 75
          ? `Estimated annual value of ${currency.format(input.potentialValue)} places this account in the top revenue band.`
          : potential >= 45
            ? `Estimated annual value of ${currency.format(input.potentialValue)} is solid, but below our largest accounts.`
            : `Estimated annual value of ${currency.format(input.potentialValue)} is modest relative to the portfolio.`,
    },

    engagement: {
      score: engagement,
      reason:
        s.daysSinceContact > 14
          ? `No contact for ${s.daysSinceContact} days. Engagement has cooled since the last meeting.`
          : `${s.touchpoints30d} touchpoints and ${s.meetingsHeld} meeting${s.meetingsHeld === 1 ? '' : 's'} in the last 30 days, plus ${s.contentDownloads} content downloads.`,
    },

    purchaseIntent: {
      score: intent,
      reason: s.rfpIssued
        ? `An active RFP${s.formularyReview ? ' and a scheduled formulary review' : ''} signal a near-term buying decision.`
        : s.formularyReview
          ? 'A formulary review is on the calendar, but no formal RFP has been issued yet.'
          : s.sampleRequests > 0
            ? `${s.sampleRequests} sample request${s.sampleRequests === 1 ? '' : 's'}, but no formal buying process has started.`
            : 'No buying signals yet. The account is still in early research.',
    },

    geographic: {
      score: geo,
      reason:
        geo >= 85
          ? `${input.territory} is a priority territory with full rep coverage and payer access.`
          : geo >= 70
            ? `${input.territory} has good coverage, with some gaps in payer access.`
            : `${input.territory} has limited rep coverage, which slows follow-up.`,
    },
  }

  return factorDefinitions.map((def) => {
    const { score, reason } = raw[def.key]

    return {
      ...def,
      score,
      contribution: Math.round(score * def.weight * 10) / 10,
      reason,
      sentiment: sentimentOf(score),
    }
  })
}

export function analyze(
  base: Omit<
    QualifiedLead,
    | 'factors'
    | 'score'
    | 'tier'
    | 'engagementLevel'
    | 'purchaseIntent'
    | 'analyzedAt'
    | 'previousScore'
  >,
  previousScore: number | null = null,
): QualifiedLead {
  const factors = scoreFactors(base)
  const score = Math.round(factors.reduce((sum, f) => sum + f.contribution, 0))

  const engagement = factors.find((f) => f.key === 'engagement')!.score
  const intent = factors.find((f) => f.key === 'purchaseIntent')!.score

  return {
    ...base,
    factors,
    score,
    previousScore,
    tier: tierFor(score),
    engagementLevel: engagementLevelFor(engagement),
    purchaseIntent: purchaseIntentFor(intent),
    analyzedAt: new Date(),
  }
}

/**
 * Converts a Lead Management record into an AI-qualified lead.
 * Uses the existing six-factor scoring engine.
 */
export function qualifyManagedLead(
  lead: ManagedLead,
  previousScore: number | null = null,
): QualifiedLead {
  return analyze(
    {
      id: lead.id,
      name: lead.name,
      title: lead.title,
      organization: lead.organization,
      organizationType: lead.organizationType,
      productInterest: lead.productInterest,
      territory: lead.territory,
      location: lead.location,
      status: lead.status,
      potentialValue: lead.potentialValue,
      signals: deriveSignals(lead),
    },
    previousScore,
  )
}

/** Simulates fresh CRM and engagement signals arriving since the last scoring run. */
export function reanalyze(lead: QualifiedLead): QualifiedLead {
  const roll = (n: number) => Math.floor(Math.random() * n)
  const s = lead.signals
  const cooled = Math.random() < 0.3

  const signals: EngagementSignals = {
    touchpoints30d: Math.max(0, s.touchpoints30d + (cooled ? -roll(3) : roll(3))),
    meetingsHeld: s.meetingsHeld + (cooled ? 0 : roll(2)),
    contentDownloads: s.contentDownloads + roll(2),
    sampleRequests: s.sampleRequests + (Math.random() < 0.25 ? 1 : 0),
    rfpIssued: s.rfpIssued || Math.random() < 0.1,
    formularyReview: s.formularyReview || Math.random() < 0.15,
    daysSinceContact: cooled
      ? s.daysSinceContact + 3 + roll(5)
      : Math.max(1, s.daysSinceContact - roll(6)),
  }

  return analyze({ ...lead, signals }, lead.score)
}

/**
 * Initial qualification data from the default lead records.
 * The dashboard will be connected to browser-saved leads in the next step.
 */
export const qualifiedLeads: QualifiedLead[] = managedLeads.map((lead) =>
  qualifyManagedLead(lead),
)

export const qualificationSummary = {
  total: 2480,
  high: 328,
  medium: 892,
  low: 1260,
}

export const tierTrend = [
  { month: 'Jun', High: 214, Medium: 702, Low: 1084 },
  { month: 'Jul', High: 236, Medium: 731, Low: 1102 },
  { month: 'Aug', High: 251, Medium: 768, Low: 1139 },
  { month: 'Sep', High: 277, Medium: 806, Low: 1171 },
  { month: 'Oct', High: 301, Medium: 851, Low: 1218 },
  { month: 'Nov', High: 328, Medium: 892, Low: 1260 },
]

export type RecommendationKind =
  | 'escalate'
  | 'demo'
  | 'follow-up'
  | 'information'
  | 'formulary'

export interface Recommendation {
  id: string
  kind: RecommendationKind
  title: string
  detail: string
  urgency: 'Today' | 'This week' | 'This month'
}

export function recommendationsFor(lead: QualifiedLead): Recommendation[] {
  const f = Object.fromEntries(
    lead.factors.map((x) => [x.key, x.score]),
  ) as Record<FactorKey, number>

  const recs: Recommendation[] = []
  const s = lead.signals

  if (lead.tier === 'High' && f.purchaseIntent >= 70) {
    recs.push({
      id: `${lead.id}-escalate`,
      kind: 'escalate',
      title: 'Escalate to Key Account Director',
      detail: `Score of ${lead.score} with strong buying signals. Bring in senior leadership and market access before the decision window closes.`,
      urgency: 'Today',
    })
  }

  if (s.daysSinceContact > 14) {
    recs.push({
      id: `${lead.id}-follow-up`,
      kind: 'follow-up',
      title: 'Arrange a follow-up meeting',
      detail: `${lead.name} has not been contacted in ${s.daysSinceContact} days. Re-engage with a short check-in on open questions.`,
      urgency: lead.tier === 'High' ? 'Today' : 'This week',
    })
  }

  if (f.engagement >= 60 && s.meetingsHeld < 3 && f.productInterest >= 75) {
    recs.push({
      id: `${lead.id}-demo`,
      kind: 'demo',
      title: `Schedule a ${lead.productInterest} demonstration`,
      detail: 'Interest is high but the clinical team has not seen a full product walkthrough. Offer an in-service with the MSL.',
      urgency: 'This week',
    })
  }

  if (s.formularyReview && !s.rfpIssued) {
    recs.push({
      id: `${lead.id}-formulary`,
      kind: 'formulary',
      title: 'Prepare a P&T committee dossier',
      detail: 'A formulary review is scheduled. Send the AMCP dossier and budget impact model ahead of the meeting.',
      urgency: 'This week',
    })
  }

  if (f.engagement < 60 || s.contentDownloads <= 2) {
    recs.push({
      id: `${lead.id}-information`,
      kind: 'information',
      title: 'Send product information',
      detail: `Share the ${lead.productInterest} clinical summary and dosing guide to build familiarity before the next touchpoint.`,
      urgency: 'This month',
    })
  }

  if (recs.length === 0) {
    recs.push({
      id: `${lead.id}-follow-up`,
      kind: 'follow-up',
      title: 'Arrange a follow-up meeting',
      detail: 'Keep momentum with a scheduled check-in to confirm next steps and timelines.',
      urgency: 'This week',
    })
  }

  return recs
}
