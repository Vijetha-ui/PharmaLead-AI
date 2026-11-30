import {
  Bell,
  BrainCircuit,
  ChartNoAxesCombined,
  LayoutDashboard,
  type LucideIcon,
  Settings,
  Shuffle,
  Sparkles,
  Users,
} from 'lucide-react'

export interface NavItem {
  label: string
  href: string
  icon: LucideIcon
  description: string
  badge?: number
}

export const navItems: NavItem[] = [
  {
    label: 'Command Center',
    href: '/',
    icon: LayoutDashboard,
    description: 'Real-time overview of lead pipeline, qualification and territory performance.',
  },
  {
    label: 'Lead Management',
    href: '/leads',
    icon: Users,
    description: 'Search, filter and manage every lead across territories and products.',
  },
  {
    label: 'AI Qualification',
    href: '/qualification',
    icon: BrainCircuit,
    description:
      'Explainable AI scoring models that rank leads by fit, intent and prescribing potential.',
  },
  {
    label: 'Smart Assignment',
    href: '/assignment',
    icon: Shuffle,
    description:
      'Route qualified leads to the right representative based on territory, expertise and capacity.',
    badge: 46,
  },
  {
    label: 'AI Sales Copilot',
    href: '/copilot',
    icon: Sparkles,
    description:
      'Generate call prep, compliant outreach drafts and objection handling for every account.',
  },
  {
    label: 'Opportunity Analytics',
    href: '/analytics',
    icon: ChartNoAxesCombined,
    description: 'Forecast pipeline, win rates and revenue by product, territory and segment.',
  },
  {
    label: 'Notifications',
    href: '/notifications',
    icon: Bell,
    description: 'Alerts for critical leads, SLA breaches and AI-detected risks.',
    badge: 3,
  },
  {
    label: 'Settings',
    href: '/settings',
    icon: Settings,
    description: 'Configure scoring thresholds, territories, users and integrations.',
  },
]

export function getNavItem(href: string) {
  return navItems.find((item) => item.href === href)
}
