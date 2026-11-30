import { leads as baseLeads, type Lead, type LeadStatus, type Priority, type Territory } from './mock-data'

export const organizationTypes = [
  'Hospital System',
  'Academic Medical Center',
  'Specialty Clinic',
  'Group Practice',
  'Specialty Pharmacy',
  'Cancer Center',
  'Integrated Delivery Network',
] as const
export type OrganizationType = (typeof organizationTypes)[number]

export const products = [
  'Oncoral IV',
  'Cardiovex 20mg',
  'Immunexa Biosimilar',
  'Glucavia XR',
  'Respiron Inhaler',
  'Neurazen ER',
] as const

export const leadSources = [
  'Medical Conference',
  'Website Inquiry',
  'Rep Referral',
  'KOL Referral',
  'Webinar',
  'Medical Information Request',
  'Trade Publication',
] as const
export type LeadSource = (typeof leadSources)[number]

export const territories: Territory[] = ['Northeast', 'Southeast', 'Midwest', 'West', 'Southwest', 'Pacific NW']
export const priorities: Priority[] = ['Critical', 'High', 'Medium', 'Low']
export const statuses: LeadStatus[] = ['New', 'Qualified', 'Contacted', 'Proposal', 'Negotiation', 'Stalled', 'Won']

export const locations: { label: string; territory: Territory }[] = [
  { label: 'Boston, MA', territory: 'Northeast' },
  { label: 'New York, NY', territory: 'Northeast' },
  { label: 'Philadelphia, PA', territory: 'Northeast' },
  { label: 'Hartford, CT', territory: 'Northeast' },
  { label: 'Atlanta, GA', territory: 'Southeast' },
  { label: 'Tampa, FL', territory: 'Southeast' },
  { label: 'Charlotte, NC', territory: 'Southeast' },
  { label: 'Nashville, TN', territory: 'Southeast' },
  { label: 'Chicago, IL', territory: 'Midwest' },
  { label: 'Minneapolis, MN', territory: 'Midwest' },
  { label: 'Columbus, OH', territory: 'Midwest' },
  { label: 'Detroit, MI', territory: 'Midwest' },
  { label: 'San Francisco, CA', territory: 'West' },
  { label: 'Los Angeles, CA', territory: 'West' },
  { label: 'Denver, CO', territory: 'West' },
  { label: 'Salt Lake City, UT', territory: 'West' },
  { label: 'Phoenix, AZ', territory: 'Southwest' },
  { label: 'Dallas, TX', territory: 'Southwest' },
  { label: 'Houston, TX', territory: 'Southwest' },
  { label: 'Albuquerque, NM', territory: 'Southwest' },
  { label: 'Seattle, WA', territory: 'Pacific NW' },
  { label: 'Portland, OR', territory: 'Pacific NW' },
  { label: 'Spokane, WA', territory: 'Pacific NW' },
  { label: 'Boise, ID', territory: 'Pacific NW' },
]

export type ActivityType = 'created' | 'email' | 'call' | 'meeting' | 'ai' | 'status' | 'assignment'

export interface Activity {
  id: string
  type: ActivityType
  title: string
  detail: string
  time: string
  actor: string
}

export interface ManagedLead extends Lead {
  email: string
  phone: string
  organizationType: OrganizationType
  location: string
  source: LeadSource
  createdAt: string
  activities: Activity[]
}

type Enrichment = Pick<ManagedLead, 'email' | 'phone' | 'organizationType' | 'location' | 'source' | 'createdAt'>

const enrichment: Record<string, Enrichment> = {
  'LD-24081': { email: 'e.vasquez@stmeridian.org', phone: '(617) 555-0142', organizationType: 'Hospital System', location: 'Boston, MA', source: 'KOL Referral', createdAt: 'Oct 14, 2026' },
  'LD-24077': { email: 'rokafor@lakeshorecardio.com', phone: '(312) 555-0188', organizationType: 'Group Practice', location: 'Chicago, IL', source: 'Medical Conference', createdAt: 'Oct 22, 2026' },
  'LD-24072': { email: 's.lindqvist@pacificcrest.org', phone: '(206) 555-0117', organizationType: 'Academic Medical Center', location: 'Seattle, WA', source: 'Webinar', createdAt: 'Nov 2, 2026' },
  'LD-24069': { email: 'jwhitfield@sunbeltdiabetes.org', phone: '(602) 555-0163', organizationType: 'Specialty Clinic', location: 'Phoenix, AZ', source: 'Rep Referral', createdAt: 'Nov 5, 2026' },
  'LD-24063': { email: 'malvarez@gulfviewregional.org', phone: '(813) 555-0129', organizationType: 'Hospital System', location: 'Tampa, FL', source: 'Website Inquiry', createdAt: 'Sep 28, 2026' },
  'LD-24058': { email: 'k.watanabe@cedarvalleyneuro.com', phone: '(303) 555-0194', organizationType: 'Specialty Clinic', location: 'Denver, CO', source: 'Trade Publication', createdAt: 'Nov 11, 2026' },
  'LD-24052': { email: 'hbrooks@northbridgeonc.com', phone: '(215) 555-0151', organizationType: 'Cancer Center', location: 'Philadelphia, PA', source: 'Medical Conference', createdAt: 'Oct 30, 2026' },
  'LD-24047': { email: 'tgreer@heartlandcare.org', phone: '(614) 555-0176', organizationType: 'Integrated Delivery Network', location: 'Columbus, OH', source: 'Rep Referral', createdAt: 'Sep 19, 2026' },
  'LD-24041': { email: 'agrant@magnoliahealth.org', phone: '(404) 555-0133', organizationType: 'Hospital System', location: 'Atlanta, GA', source: 'Medical Information Request', createdAt: 'Nov 30, 2026' },
  'LD-24036': { email: 'robert.kim@ggspecialtyrx.com', phone: '(415) 555-0108', organizationType: 'Specialty Pharmacy', location: 'San Francisco, CA', source: 'Webinar', createdAt: 'Nov 18, 2026' },
  'LD-24030': { email: 'omarsh@desertspringsmg.com', phone: '(505) 555-0147', organizationType: 'Group Practice', location: 'Albuquerque, NM', source: 'Website Inquiry', createdAt: 'Nov 29, 2026' },
  'LD-24024': { email: 'vhale@cascaderheum.com', phone: '(503) 555-0185', organizationType: 'Specialty Clinic', location: 'Portland, OR', source: 'KOL Referral', createdAt: 'Aug 12, 2026' },
  'LD-24019': { email: 'grace.liu@harborviewcancer.org', phone: '(860) 555-0122', organizationType: 'Cancer Center', location: 'Hartford, CT', source: 'Medical Conference', createdAt: 'Nov 8, 2026' },
  'LD-24012': { email: 'sadeyemi@riverbendhospital.org', phone: '(612) 555-0169', organizationType: 'Hospital System', location: 'Minneapolis, MN', source: 'Rep Referral', createdAt: 'Oct 3, 2026' },
}

const additionalLeads: (Lead & Enrichment)[] = [
  { id: 'LD-24006', name: 'Dr. Priya Raman', title: 'Director of Hematology', organization: 'Lone Star University Health', productInterest: 'Oncoral IV', territory: 'Southwest', aiScore: 83, priority: 'High', status: 'Contacted', potentialValue: 940_000, lastActivity: '8h ago', owner: 'Daniel Reyes', email: 'praman@lonestaruhealth.edu', phone: '(214) 555-0136', organizationType: 'Academic Medical Center', location: 'Dallas, TX', source: 'KOL Referral', createdAt: 'Nov 9, 2026' },
  { id: 'LD-23998', name: 'Michael Torres', title: 'Director of Pharmacy', organization: 'Bayou Health Partners', productInterest: 'Glucavia XR', territory: 'Southwest', aiScore: 61, priority: 'Medium', status: 'New', potentialValue: 330_000, lastActivity: '1d ago', owner: null, email: 'mtorres@bayouhealth.org', phone: '(713) 555-0191', organizationType: 'Integrated Delivery Network', location: 'Houston, TX', source: 'Webinar', createdAt: 'Nov 28, 2026' },
  { id: 'LD-23991', name: 'Dr. Laura Chen', title: 'Chief of Pulmonary Medicine', organization: 'Empire Lung & Sleep Center', productInterest: 'Respiron Inhaler', territory: 'Northeast', aiScore: 88, priority: 'High', status: 'Qualified', potentialValue: 760_000, lastActivity: '5h ago', owner: 'Marcus Chen', email: 'lchen@empirelung.com', phone: '(212) 555-0158', organizationType: 'Specialty Clinic', location: 'New York, NY', source: 'Medical Conference', createdAt: 'Nov 14, 2026' },
  { id: 'LD-23984', name: 'Dr. Marcus Bell', title: 'Neurology Practice Partner', organization: 'Music City Neurology', productInterest: 'Neurazen ER', territory: 'Southeast', aiScore: 52, priority: 'Low', status: 'Contacted', potentialValue: 160_000, lastActivity: '6d ago', owner: 'Aisha Bello', email: 'mbell@musiccityneuro.com', phone: '(615) 555-0114', organizationType: 'Group Practice', location: 'Nashville, TN', source: 'Trade Publication', createdAt: 'Oct 27, 2026' },
  { id: 'LD-23977', name: 'Jennifer Okoro, PharmD', title: 'Specialty Pharmacy Manager', organization: 'Great Lakes Specialty Rx', productInterest: 'Immunexa Biosimilar', territory: 'Midwest', aiScore: 74, priority: 'Medium', status: 'Proposal', potentialValue: 480_000, lastActivity: '2d ago', owner: 'Priya Natarajan', email: 'jokoro@greatlakesrx.com', phone: '(313) 555-0172', organizationType: 'Specialty Pharmacy', location: 'Detroit, MI', source: 'Rep Referral', createdAt: 'Oct 18, 2026' },
  { id: 'LD-23970', name: 'Dr. Daniel Navarro', title: 'Medical Oncologist', organization: 'Pacific Coast Cancer Care', productInterest: 'Oncoral IV', territory: 'West', aiScore: 79, priority: 'Medium', status: 'Qualified', potentialValue: 690_000, lastActivity: '9h ago', owner: null, email: 'dnavarro@pccancercare.com', phone: '(310) 555-0127', organizationType: 'Cancer Center', location: 'Los Angeles, CA', source: 'Website Inquiry', createdAt: 'Nov 21, 2026' },
  { id: 'LD-23963', name: 'Dr. Emily Hart', title: 'Endocrinology Section Chief', organization: 'Inland Northwest Health', productInterest: 'Glucavia XR', territory: 'Pacific NW', aiScore: 66, priority: 'Medium', status: 'New', potentialValue: 270_000, lastActivity: '12h ago', owner: null, email: 'ehart@inwhealth.org', phone: '(509) 555-0143', organizationType: 'Hospital System', location: 'Spokane, WA', source: 'Medical Information Request', createdAt: 'Nov 29, 2026' },
  { id: 'LD-23956', name: 'Steven Park', title: 'VP, Value Analysis', organization: 'Carolina Unified Health', productInterest: 'Cardiovex 20mg', territory: 'Southeast', aiScore: 43, priority: 'Low', status: 'Stalled', potentialValue: 210_000, lastActivity: '21d ago', owner: 'Aisha Bello', email: 'spark@carolinaunified.org', phone: '(704) 555-0189', organizationType: 'Integrated Delivery Network', location: 'Charlotte, NC', source: 'Trade Publication', createdAt: 'Sep 10, 2026' },
]

export function buildActivities(lead: Lead & Enrichment): Activity[] {
  const items: Activity[] = [
    {
      id: `${lead.id}-created`,
      type: 'created',
      title: 'Lead captured',
      detail: `Source: ${lead.source}`,
      time: lead.createdAt,
      actor: 'System',
    },
    {
      id: `${lead.id}-ai`,
      type: 'ai',
      title: `AI scored lead at ${lead.aiScore}`,
      detail: `${lead.priority} priority based on ${lead.organizationType.toLowerCase()} fit and ${lead.productInterest} demand signals.`,
      time: lead.createdAt,
      actor: 'PharmaLead AI',
    },
  ]

  if (lead.owner) {
    items.push({
      id: `${lead.id}-assign`,
      type: 'assignment',
      title: `Assigned to ${lead.owner}`,
      detail: `Smart Assignment matched ${lead.territory} territory coverage.`,
      time: lead.createdAt,
      actor: 'Smart Assignment',
    })
  }

  if (['Contacted', 'Proposal', 'Negotiation', 'Stalled', 'Won'].includes(lead.status)) {
    items.push({
      id: `${lead.id}-call`,
      type: 'call',
      title: 'Discovery call completed',
      detail: `Discussed formulary timelines and ${lead.productInterest} clinical outcomes.`,
      time: '1 week ago',
      actor: lead.owner ?? 'Inside Sales',
    })
  }

  if (['Proposal', 'Negotiation', 'Won'].includes(lead.status)) {
    items.push({
      id: `${lead.id}-meeting`,
      type: 'meeting',
      title: 'Proposal reviewed with buying committee',
      detail: 'Pricing, contracting tiers and patient support programs presented.',
      time: '4 days ago',
      actor: lead.owner ?? 'Inside Sales',
    })
  }

  items.push({
    id: `${lead.id}-latest`,
    type: lead.status === 'Stalled' ? 'status' : 'email',
    title: lead.status === 'Stalled' ? 'Marked as stalled' : 'Follow-up email sent',
    detail:
      lead.status === 'Stalled'
        ? 'No response to the last two touchpoints. Re-engagement recommended.'
        : `Shared ${lead.productInterest} clinical summary and payer coverage overview.`,
    time: lead.lastActivity,
    actor: lead.status === 'Stalled' ? 'PharmaLead AI' : (lead.owner ?? 'Inside Sales'),
  })

  return items.reverse()
}

export const managedLeads: ManagedLead[] = [
  ...baseLeads.map((lead) => ({ ...lead, ...enrichment[lead.id] })),
  ...additionalLeads,
].map((lead) => ({ ...lead, activities: buildActivities(lead) }))

export const leadSummary = {
  total: 2480,
  newLeads: 186,
  qualified: 1640,
  unassigned: 46,
}
