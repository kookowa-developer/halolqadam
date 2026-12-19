import Link from 'next/link'
import { DemoClient } from '@/components/demo/demo-client'
import { Logo } from '@/components/logo'
import { get } from '@/lib/db'
import { getDemoGroup, getDemoShareToken } from '@/lib/queries'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Taqdimot rejimi' }

export default async function DemoPage() {
  const group = getDemoGroup()
  let summary: {
    groupName: string
    kindergartenName: string
    children: number
    attempts: number
    fairPercent: number
    shareToken: string
  } | null = null

  if (group) {
    const stats = get<{ children: number; attempts: number; fair: number }>(
      `SELECT
         (SELECT COUNT(*) FROM child_profiles WHERE group_id = ?) AS children,
         (SELECT COUNT(*) FROM attempts a JOIN child_profiles c ON c.id = a.child_id WHERE c.group_id = ?) AS attempts,
         (SELECT COALESCE(SUM(a.is_fair), 0) FROM attempts a JOIN child_profiles c ON c.id = a.child_id WHERE c.group_id = ?) AS fair`,
      group.id,
      group.id,
      group.id,
    )
    if (stats && stats.children > 0) {
      summary = {
        groupName: group.name,
        kindergartenName: group.kg_name,
        children: stats.children,
        attempts: stats.attempts,
        fairPercent: stats.attempts > 0 ? Math.round((stats.fair / stats.attempts) * 100) : 0,
        shareToken: getDemoShareToken() ?? '',
      }
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/70 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-1 text-sm font-semibold" aria-label="Taqdimot navigatsiyasi">
            <Link href="/ochiq-hisobot" className="hidden rounded-full px-3.5 py-2 text-muted-foreground hover:bg-secondary hover:text-foreground sm:inline-flex">
              Ochiq hisobot
            </Link>
            <Link href="/hamkorlar" className="hidden rounded-full px-3.5 py-2 text-muted-foreground hover:bg-secondary hover:text-foreground sm:inline-flex">
              Hamkorlik
            </Link>
            <Link href="/auth" className="rounded-full bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90">
              Kirish
            </Link>
          </nav>
        </div>
      </header>
      <DemoClient initialSummary={summary} initialShareToken={summary?.shareToken || null} />
    </div>
  )
}
