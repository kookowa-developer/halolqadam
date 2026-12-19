import { redirect } from 'next/navigation'
import { AppShell, type NavItem } from '@/components/app-shell'
import { JoinGroupForm } from '@/components/teacher/join-group-form'
import { TeacherClient } from '@/components/teacher/teacher-client'
import { getCurrentUser } from '@/lib/auth'
import {
  getAttemptsForChild,
  getDemoGroup,
  getGroupChildren,
  getGroupForTeacher,
  getShareLinksForGroup,
  listEpisodes,
} from '@/lib/queries'
import { ROLE_HOME, type Role } from '@/lib/types'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Tarbiyachi paneli' }

const NAV: NavItem[] = [
  { href: '/teacher', label: 'Guruh', icon: 'group' },
  { href: '/play', label: 'Bola rejimi', icon: 'play' },
  { href: '/ochiq-hisobot', label: 'Ochiq hisobot', icon: 'report' },
]

export default async function TeacherPage({ searchParams }: { searchParams: Promise<{ demo?: string }> }) {
  const { demo } = await searchParams
  const isDemo = demo === '1'
  const user = await getCurrentUser()

  let group: { id: string; name: string; kg_name: string; district: string; invite_code: string } | undefined
  let teacherName = 'Zilola Demo tarbiyachi'

  if (isDemo) {
    const demoGroup = getDemoGroup()
    if (!demoGroup) redirect('/demo')
    group = { ...demoGroup, district: 'Yunusobod tumani' }
  } else {
    if (!user) redirect('/auth')
    if (user.role !== 'TEACHER') redirect(ROLE_HOME[user.role])
    group = getGroupForTeacher(user.id)
    teacherName = user.fullName
  }

  const shellUser: { fullName: string; role: Role } = user
    ? { fullName: user.fullName, role: user.role }
    : { fullName: 'Zilola Demo tarbiyachi', role: 'TEACHER' }

  if (!group) {
    return (
      <AppShell user={shellUser} nav={NAV}>
        <div className="mx-auto max-w-xl rounded-[2.5rem] border border-border bg-card p-8 text-center sm:p-10">
          <h1 className="text-2xl font-semibold text-ink">Guruh hali biriktirilmagan</h1>
          <p className="mt-3 text-pretty leading-relaxed text-muted-foreground">
            Bog‘cha kodini kiriting — guruh sizga biriktiriladi va bolalar ro‘yxati shu yerda paydo bo‘ladi. Kodni
            bog‘cha rahbari yoki administrator beradi.
          </p>
          <div className="flex justify-center">
            <JoinGroupForm />
          </div>
        </div>
      </AppShell>
    )
  }

  const children = getGroupChildren(group.id)
  const childStats: Record<string, { attempts: number; fairPercent: number; lastAt: string | null }> = {}
  for (const child of children) {
    const attempts = getAttemptsForChild(child.id, 100)
    const fair = attempts.filter((a) => a.is_fair === 1).length
    childStats[child.id] = {
      attempts: attempts.length,
      fairPercent: attempts.length > 0 ? Math.round((fair / attempts.length) * 100) : 0,
      lastAt: attempts[0]?.created_at ?? null,
    }
  }

  return (
    <AppShell user={shellUser} nav={NAV} demo={isDemo}>
      <TeacherClient
        teacherName={teacherName}
        group={group}
        children={children}
        childStats={childStats}
        episodes={listEpisodes(true)}
        shareLinks={getShareLinksForGroup(group.id)}
        demo={isDemo}
      />
    </AppShell>
  )
}
