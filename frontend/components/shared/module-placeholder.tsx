import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { PageHeader } from './card'
import { getNavItem } from '@/lib/navigation'

export function ModulePlaceholder({ href, highlights }: { href: string; highlights: string[] }) {
  const item = getNavItem(href)!
  const Icon = item.icon
  return (
    <>
      <PageHeader title={item.label} description={item.description} />
      <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-soft to-teal-soft text-primary">
          <Icon className="size-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-lg font-semibold">{item.label} module</h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground text-pretty">
          This workspace is part of the PharmaLead AI roadmap. Here&apos;s what it will include:
        </p>
        <ul className="mx-auto mt-6 grid max-w-2xl gap-3 text-left sm:grid-cols-2">
          {highlights.map((h) => (
            <li key={h} className="rounded-lg border border-border bg-background px-4 py-3 text-sm">
              {h}
            </li>
          ))}
        </ul>
        <Link
          href="/"
          className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Command Center
        </Link>
      </div>
    </>
  )
}
