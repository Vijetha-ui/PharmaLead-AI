export type Priority = 'Critical' | 'High' | 'Medium' | 'Low'
export type LeadStatus =
  | 'New'
  | 'Qualified'
  | 'Contacted'
  | 'Proposal'
  | 'Negotiation'
  | 'Stalled'
  | 'Won'

export type Territory =
  | 'Northeast'
  | 'Southeast'
  | 'Midwest'
  | 'West'
  | 'Southwest'
  | 'Pacific NW'

export interface Lead {
  id: string
  name: string
  title: string
  organization: string
  productInterest: string
  territory: Territory
  aiScore: number
  priority: Priority
  status: LeadStatus
  potentialValue: number
  lastActivity: string
  owner: string | null
}

export interface Kpi {
  id: string
  label: string
  value: string
  delta: number
  deltaLabel: string
  icon: 'users' | 'badge-check' | 'flame' | 'user-plus' | 'trending-up' | 'sparkles' | 'user-x' | 'brain' | 'gauge'
  tone: 'indigo' | 'teal' | 'danger' | 'warning' | 'success'
  invertDelta?: boolean
}

export const kpis: Kpi[] = [
  {
    id: 'total',
    label: 'Total Leads',
    value: '2,480',
    delta: 12.4,
    deltaLabel: 'vs last quarter',
    icon: 'users',
    tone: 'indigo',
  },
  {
    id: 'qualified',
    label: 'Qualified Leads',
    value: '1,640',
    delta: 9.1,
    deltaLabel: '66.1% qualification rate',
    icon: 'badge-check',
    tone: 'teal',
  },
  {
    id: 'high-priority',
    label: 'High Priority Leads',
    value: '328',
    delta: 18.6,
    deltaLabel: 'AI score above 85',
    icon: 'flame',
    tone: 'danger',
  },
  {
    id: 'pending',
    label: 'Pending Assignments',
    value: '46',
    delta: -8.0,
    deltaLabel: 'avg. wait 3.2 hrs',
    icon: 'user-plus',
    tone: 'warning',
    invertDelta: true,
  },
  {
    id: 'conversion',
    label: 'Conversion Rate',
    value: '32.8%',
    delta: 2.3,
    deltaLabel: 'pts vs last quarter',
    icon: 'trending-up',
    tone: 'success',
  },
]

export const monthlyAcquisition = [
  { month: 'Dec', leads: 148, qualified: 96 },
  { month: 'Jan', leads: 162, qualified: 104 },
  { month: 'Feb', leads: 171, qualified: 110 },
  { month: 'Mar', leads: 185, qualified: 120 },
  { month: 'Apr', leads: 190, qualified: 125 },
  { month: 'May', leads: 204, qualified: 134 },
  { month: 'Jun', leads: 212, qualified: 140 },
  { month: 'Jul', leads: 221, qualified: 146 },
  { month: 'Aug', leads: 229, qualified: 152 },
  { month: 'Sep', leads: 236, qualified: 158 },
  { month: 'Oct', leads: 248, qualified: 166 },
  { month: 'Nov', leads: 274, qualified: 189 },
]

export const qualificationDistribution = [
  { stage: 'Sales Qualified', value: 612, color: 'var(--chart-1)' },
  { stage: 'Marketing Qualified', value: 1028, color: 'var(--chart-2)' },
  { stage: 'Nurturing', value: 486, color: 'var(--chart-3)' },
  { stage: 'Unqualified', value: 354, color: 'var(--chart-5)' },
]

export const territoryPerformance = [
  { territory: 'Northeast', leads: 520, qualified: 360, converted: 182, pipeline: 14.8 },
  { territory: 'West', leads: 470, qualified: 318, converted: 159, pipeline: 12.1 },
  { territory: 'Southeast', leads: 430, qualified: 286, converted: 141, pipeline: 10.6 },
  { territory: 'Midwest', leads: 390, qualified: 252, converted: 124, pipeline: 9.2 },
  { territory: 'Southwest', leads: 340, qualified: 214, converted: 104, pipeline: 7.4 },
  { territory: 'Pacific NW', leads: 330, qualified: 210, converted: 103, pipeline: 7.9 },
]

export const leads: Lead[] = [
  {
    id: 'LD-24081',
    name: 'Dr. Elena Vasquez',
    title: 'Chief of Oncology',
    organization: 'St. Meridian Health System',
    productInterest: 'Oncoral IV',
    territory: 'Northeast',
    aiScore: 96,
    priority: 'Critical',
    status: 'Negotiation',
    potentialValue: 1_840_000,
    lastActivity: '2h ago',
    owner: 'Marcus Chen',
  },
  {
    id: 'LD-24077',
    name: 'Dr. Raymond Okafor',
    title: 'Director of Cardiology',
    organization: 'Lakeshore Cardiology Group',
    productInterest: 'Cardiovex 20mg',
    territory: 'Midwest',
    aiScore: 92,
    priority: 'Critical',
    status: 'Proposal',
    potentialValue: 960_000,
    lastActivity: '4h ago',
    owner: 'Priya Natarajan',
  },
  {
    id: 'LD-24072',
    name: 'Sarah Lindqvist, PharmD',
    title: 'Formulary Committee Chair',
    organization: 'Pacific Crest Medical Center',
    productInterest: 'Immunexa Biosimilar',
    territory: 'Pacific NW',
    aiScore: 89,
    priority: 'High',
    status: 'Qualified',
    potentialValue: 1_220_000,
    lastActivity: '6h ago',
    owner: null,
  },
  {
    id: 'LD-24069',
    name: 'Dr. James Whitfield',
    title: 'Head of Endocrinology',
    organization: 'Sunbelt Diabetes Institute',
    productInterest: 'Glucavia XR',
    territory: 'Southwest',
    aiScore: 87,
    priority: 'High',
    status: 'Contacted',
    potentialValue: 640_000,
    lastActivity: '1d ago',
    owner: 'Daniel Reyes',
  },
  {
    id: 'LD-24063',
    name: 'Monica Alvarez',
    title: 'VP, Pharmacy Services',
    organization: 'Gulfview Regional Hospital',
    productInterest: 'Respiron Inhaler',
    territory: 'Southeast',
    aiScore: 84,
    priority: 'High',
    status: 'Stalled',
    potentialValue: 410_000,
    lastActivity: '12d ago',
    owner: 'Aisha Bello',
  },
  {
    id: 'LD-24058',
    name: 'Dr. Kenji Watanabe',
    title: 'Neurology Department Lead',
    organization: 'Cedar Valley Neuroscience',
    productInterest: 'Neurazen ER',
    territory: 'West',
    aiScore: 81,
    priority: 'High',
    status: 'Qualified',
    potentialValue: 720_000,
    lastActivity: '1d ago',
    owner: null,
  },
  {
    id: 'LD-24052',
    name: 'Dr. Hannah Brooks',
    title: 'Medical Director',
    organization: 'Northbridge Oncology Partners',
    productInterest: 'Oncoral IV',
    territory: 'Northeast',
    aiScore: 78,
    priority: 'Medium',
    status: 'Proposal',
    potentialValue: 880_000,
    lastActivity: '2d ago',
    owner: 'Marcus Chen',
  },
  {
    id: 'LD-24047',
    name: 'Thomas Greer',
    title: 'Procurement Manager',
    organization: 'Heartland Integrated Care',
    productInterest: 'Cardiovex 20mg',
    territory: 'Midwest',
    aiScore: 72,
    priority: 'Medium',
    status: 'Stalled',
    potentialValue: 350_000,
    lastActivity: '18d ago',
    owner: 'Priya Natarajan',
  },
  {
    id: 'LD-24041',
    name: 'Dr. Aaliyah Grant',
    title: 'Pulmonology Chief',
    organization: 'Magnolia Health Network',
    productInterest: 'Respiron Inhaler',
    territory: 'Southeast',
    aiScore: 68,
    priority: 'Medium',
    status: 'New',
    potentialValue: 290_000,
    lastActivity: '3h ago',
    owner: null,
  },
  {
    id: 'LD-24036',
    name: 'Robert Kim, MBA',
    title: 'Director of Supply Chain',
    organization: 'Golden Gate Specialty Pharmacy',
    productInterest: 'Immunexa Biosimilar',
    territory: 'West',
    aiScore: 64,
    priority: 'Medium',
    status: 'Contacted',
    potentialValue: 520_000,
    lastActivity: '3d ago',
    owner: 'Daniel Reyes',
  },
  {
    id: 'LD-24030',
    name: 'Dr. Olivia Marsh',
    title: 'Clinical Pharmacist',
    organization: 'Desert Springs Medical Group',
    productInterest: 'Glucavia XR',
    territory: 'Southwest',
    aiScore: 55,
    priority: 'Low',
    status: 'New',
    potentialValue: 180_000,
    lastActivity: '5h ago',
    owner: null,
  },
  {
    id: 'LD-24024',
    name: 'Dr. Victor Hale',
    title: 'Rheumatology Practice Owner',
    organization: 'Cascade Rheumatology Clinic',
    productInterest: 'Immunexa Biosimilar',
    territory: 'Pacific NW',
    aiScore: 91,
    priority: 'Critical',
    status: 'Won',
    potentialValue: 1_060_000,
    lastActivity: '1d ago',
    owner: 'Aisha Bello',
  },
  {
    id: 'LD-24019',
    name: 'Grace Liu, RN',
    title: 'Infusion Center Manager',
    organization: 'Harborview Cancer Institute',
    productInterest: 'Oncoral IV',
    territory: 'Northeast',
    aiScore: 47,
    priority: 'Low',
    status: 'Qualified',
    potentialValue: 220_000,
    lastActivity: '4d ago',
    owner: null,
  },
  {
    id: 'LD-24012',
    name: 'Dr. Samuel Adeyemi',
    title: 'Chief Medical Officer',
    organization: 'Riverbend Community Hospital',
    productInterest: 'Neurazen ER',
    territory: 'Midwest',
    aiScore: 76,
    priority: 'Medium',
    status: 'Negotiation',
    potentialValue: 610_000,
    lastActivity: '6h ago',
    owner: 'Priya Natarajan',
  },
]

export type InsightCategory = 'high-value' | 'attention' | 'stalled' | 'actions'

export interface Insight {
  id: string
  category: InsightCategory
  title: string
  detail: string
  meta: string
  leadId?: string
}

export const insights: Insight[] = [
  {
    id: 'i1',
    category: 'high-value',
    title: 'St. Meridian Health System — Oncoral IV',
    detail:
      'Formulary review moved up to Dec 9. Buying committee engagement up 3.4× in the last 14 days.',
    meta: '$1.84M potential · 94% win likelihood',
    leadId: 'LD-24081',
  },
  {
    id: 'i2',
    category: 'high-value',
    title: 'Pacific Crest Medical Center — Immunexa',
    detail:
      'Matches profile of 6 previously won biosimilar accounts. Currently unassigned.',
    meta: '$1.22M potential · 88% fit score',
    leadId: 'LD-24072',
  },
  {
    id: 'i3',
    category: 'high-value',
    title: 'Lakeshore Cardiology Group — Cardiovex',
    detail:
      'Prescribing volume for competitor statin declined 22% QoQ, signalling switching intent.',
    meta: '$960K potential · 82% win likelihood',
    leadId: 'LD-24077',
  },
  {
    id: 'i4',
    category: 'attention',
    title: 'Dr. Aaliyah Grant requested a sample kit',
    detail:
      'Inbound request via medical information portal 3 hours ago. SLA breach in 21 hours.',
    meta: 'Respiron Inhaler · Southeast',
    leadId: 'LD-24041',
  },
  {
    id: 'i5',
    category: 'attention',
    title: '2 critical leads awaiting rep assignment',
    detail:
      'Pacific Crest Medical Center and Cedar Valley Neuroscience have no owner after 6+ hours.',
    meta: 'Smart Assignment recommended',
  },
  {
    id: 'i6',
    category: 'attention',
    title: 'Contract terms flagged on Riverbend deal',
    detail:
      'Requested rebate tier exceeds regional guidelines by 4.5%. Requires market access review.',
    meta: 'Neurazen ER · Midwest',
    leadId: 'LD-24012',
  },
  {
    id: 'i7',
    category: 'stalled',
    title: 'Gulfview Regional Hospital — 12 days inactive',
    detail:
      'Last touchpoint was an unanswered pricing email. Champion changed roles on Nov 21.',
    meta: '$410K at risk · Respiron Inhaler',
    leadId: 'LD-24063',
  },
  {
    id: 'i8',
    category: 'stalled',
    title: 'Heartland Integrated Care — 18 days inactive',
    detail:
      'Procurement cycle paused pending budget approval. Similar deals resumed after CFO outreach.',
    meta: '$350K at risk · Cardiovex 20mg',
    leadId: 'LD-24047',
  },
  {
    id: 'a1',
    category: 'actions',
    title: 'Schedule MSL clinical briefing with St. Meridian',
    detail: 'Share Phase III OS data ahead of the Dec 9 formulary review.',
    meta: 'Owner: Marcus Chen · Due Dec 3',
  },
  {
    id: 'a2',
    category: 'actions',
    title: 'Auto-assign Pacific Crest to Aisha Bello',
    detail: 'Highest biosimilar win rate in Pacific NW (41%) with available capacity.',
    meta: 'Smart Assignment · Confidence 93%',
  },
  {
    id: 'a3',
    category: 'actions',
    title: 'Re-engage Gulfview via new Pharmacy Director',
    detail: 'AI Copilot drafted an intro email referencing the respiratory adherence program.',
    meta: 'Owner: Aisha Bello · Draft ready',
  },
  {
    id: 'a4',
    category: 'actions',
    title: 'Send Cardiovex payer coverage summary to Lakeshore',
    detail: 'Coverage expanded to 3 additional regional plans as of Nov 15.',
    meta: 'Owner: Priya Natarajan · Due Dec 2',
  },
]

export interface Notification {
  id: string
  title: string
  description: string
  time: string
  type: 'lead' | 'assignment' | 'ai' | 'system'
  unread: boolean
}

export const notifications: Notification[] = [
  {
    id: 'n1',
    title: 'New critical lead scored 96',
    description: 'Dr. Elena Vasquez at St. Meridian Health System was upgraded to Critical.',
    time: '12 min ago',
    type: 'lead',
    unread: true,
  },
  {
    id: 'n2',
    title: 'Assignment pending for 6 hours',
    description: 'Pacific Crest Medical Center has not been assigned to a representative.',
    time: '48 min ago',
    type: 'assignment',
    unread: true,
  },
  {
    id: 'n3',
    title: 'Stalled opportunity detected',
    description: 'Gulfview Regional Hospital has had no activity for 12 days.',
    time: '2 hours ago',
    type: 'ai',
    unread: true,
  },
  {
    id: 'n4',
    title: 'Weekly territory report ready',
    description: 'Northeast exceeded its qualified lead target by 14%.',
    time: '5 hours ago',
    type: 'system',
    unread: false,
  },
  {
    id: 'n5',
    title: 'Copilot drafted 3 follow-up emails',
    description: 'Drafts are ready for review in AI Sales Copilot.',
    time: 'Yesterday',
    type: 'ai',
    unread: false,
  },
  {
    id: 'n6',
    title: 'Deal won: Cascade Rheumatology Clinic',
    description: 'Immunexa Biosimilar contract signed — $1.06M annual value.',
    time: 'Yesterday',
    type: 'lead',
    unread: false,
  },
]

export const currentUser = {
  name: 'Jordan Ellis',
  role: 'VP, Commercial Operations',
  initials: 'JE',
}
