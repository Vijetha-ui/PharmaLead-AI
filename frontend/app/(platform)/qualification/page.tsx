import type { Metadata } from 'next'
import { QualificationView } from '@/components/qualification/qualification-view'

export const metadata: Metadata = {
  title: 'AI Lead Qualification — PharmaLead AI',
  description: 'Intelligent lead scoring, segmentation and business potential analysis.',
}

export default function QualificationPage() {
  return <QualificationView />
}
