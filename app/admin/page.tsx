import { AdminClient } from '@/components/admin/admin-client'
import { AppShell, type NavItem } from '@/components/app-shell'
import { requireUser } from '@/lib/auth'
import { all } from '@/lib/db'
import { listEpisodes } from '@/lib/queries'
import { EPISODES_BUCKET, storageProvider } from '@/lib/storage'
import type { AuditEntry } from '@/lib/types'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Admin panel' }

const NAV: NavItem[] = [
  { href: '/admin', label: 'Epizodlar', icon: 'episodes' },
  { href: '/ochiq-hisobot', label: 'Ochiq hisobot', icon: 'report' },
  { href: '/demo', label: 'Taqdimot', icon: 'demo' },
]

export default async function AdminPage() {
  const user = await requireUser(['ADMIN'])
  const episodes = listEpisodes(false)
  const audit = all<AuditEntry>('SELECT * FROM audit_log ORDER BY created_at DESC LIMIT 30')

  return (
    <AppShell user={{ fullName: user.fullName, role: user.role }} nav={NAV}>
      <AdminClient episodes={episodes} audit={audit} storage={storageProvider()} bucket={EPISODES_BUCKET} />
    </AppShell>
  )
}
