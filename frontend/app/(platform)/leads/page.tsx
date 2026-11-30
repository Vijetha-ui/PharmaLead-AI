import type { Metadata } from 'next'
import { LeadManagementView } from '@/components/lead-management/lead-management-view'

export const metadata: Metadata = {
  title: 'Lead Management — PharmaLead AI',
  description: 'Capture, organize and manage pharmaceutical business opportunities.',
}

export default function LeadManagementPage() {
  return <LeadManagementView />
}
