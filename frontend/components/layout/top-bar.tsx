'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bell, CalendarDays, Menu, Search } from 'lucide-react'
import { navItems } from '@/lib/navigation'
import { notifications } from '@/lib/mock-data'

export function TopBar({ onOpenMobileNav }: { onOpenMobileNav: () => void }) {
  const pathname = usePathname()
  const current =
    navItems.find((item) =>
      item.href === '/' ? pathname === '/' : pathname.startsWith(item.href),
    ) ?? navItems[0]
  const unread = notifications.filter((n) => n.unread).length

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-border bg-card/90 px-4 backdrop-blur md:px-8">
      <button
        type="button"
        onClick={onOpenMobileNav}
        className="rounded-md p-2 text-muted-foreground hover:bg-muted lg:hidden"
        aria-label="Open navigation"
      >
        <Menu className="size-5" />
      </button>

      <nav aria-label="Breadcrumb" className="hidden text-sm sm:block">
        <ol className="flex items-center gap-2 text-muted-foreground">
          <li>PharmaLead AI</li>
          <li aria-hidden="true">/</li>
          <li className="font-medium text-foreground" aria-current="page">
            {current.label}
          </li>
        </ol>
      </nav>

      <div className="ml-auto flex items-center gap-2 md:gap-3">
        <label className="relative hidden md:block">
          <span className="sr-only">Search leads, accounts and products</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            placeholder="Search leads, accounts, products…"
            className="h-9 w-72 rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20"
          />
        </label>
        <div className="hidden items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-sm text-muted-foreground xl:flex">
          <CalendarDays className="size-4" aria-hidden="true" />
          <span>Nov 30, 2026</span>
        </div>
        <Link
          href="/notifications"
          className="relative rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label={`Notifications, ${unread} unread`}
        >
          <Bell className="size-5" />
          {unread > 0 && (
            <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-destructive ring-2 ring-card" />
          )}
        </Link>
      </div>
    </header>
  )
}
