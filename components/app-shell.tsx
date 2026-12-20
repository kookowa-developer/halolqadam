'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Baby,
  BarChart3,
  Clapperboard,
  Loader2,
  LogOut,
  PlayCircle,
  Presentation,
  Users,
} from 'lucide-react'
import { Logo } from '@/components/logo'
import { ROLE_LABELS, type Role } from '@/lib/types'
import { cn } from '@/lib/utils'

const ICONS = {
  children: Baby,
  group: Users,
  episodes: Clapperboard,
  report: BarChart3,
  demo: Presentation,
  play: PlayCircle,
} as const

export type NavItem = { href: string; label: string; icon: keyof typeof ICONS }

export function AppShell({
  user,
  nav,
  children,
  demo = false,
}: {
  user: { fullName: string; role: Role }
  nav: NavItem[]
  children: ReactNode
  demo?: boolean
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [loggingOut, setLoggingOut] = useState(false)

  async function logout() {
    setLoggingOut(true)
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
      router.push('/')
      router.refresh()
    } finally {
      setLoggingOut(false)
    }
  }

  const initials = user.fullName
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Logo />
            {demo && (
              <span className="hidden rounded-full bg-sun/50 px-3 py-1 text-xs font-bold text-sun-foreground sm:inline-flex">
                Demo ko‘rinish
              </span>
            )}
          </div>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Panel navigatsiyasi">
            {nav.map((item) => {
              const Icon = ICONS[item.icon]
              const active = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold transition-colors',
                    active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {item.label}
                </Link>
              )
            })}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2.5 rounded-full border border-border bg-card py-1 pl-1 pr-3 sm:flex">
              <span className="flex size-8 items-center justify-center rounded-full bg-lilac text-xs font-bold text-primary">
                {initials}
              </span>
              <div className="leading-tight">
                <p className="text-xs font-bold text-ink">{user.fullName}</p>
                <p className="text-[11px] font-semibold text-muted-foreground">{ROLE_LABELS[user.role]}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              disabled={loggingOut}
              className="flex size-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:text-destructive"
              aria-label="Chiqish"
              title="Chiqish"
              data-voice="chiqish | tizimdan chiqish"
              data-voice-sensitive="true"
            >
              {loggingOut ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />}
            </button>
          </div>
        </div>

        <nav className="no-scrollbar flex gap-1 overflow-x-auto border-t border-border/60 px-4 py-2 md:hidden" aria-label="Panel navigatsiyasi (mobil)">
          {nav.map((item) => {
            const Icon = ICONS[item.icon]
            const active = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold',
                  active ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
                {item.label}
              </Link>
            )
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </div>
  )
}
