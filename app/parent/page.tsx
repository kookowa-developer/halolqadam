import { redirect } from 'next/navigation'
import { AppShell, type NavItem } from '@/components/app-shell'
import { ParentClient } from '@/components/parent/parent-client'
import { getCurrentUser } from '@/lib/auth'
import {
  getAttemptsForChild,
  getChildrenForParent,
  getDemoGroup,
  getGameScoresForChild,
  getGroupChildren,
  listEpisodes,
} from '@/lib/queries'
import { ROLE_HOME, type AttemptWithEpisode, type ChildProfile, type GameScore, type Role } from '@/lib/types'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Ota-ona paneli' }

const NAV: NavItem[] = [
  { href: '/parent', label: 'Farzandlar', icon: 'children' },
  { href: '/play', label: 'Bola rejimi', icon: 'play' },
  { href: '/ochiq-hisobot', label: 'Ochiq hisobot', icon: 'report' },
]

export default async function ParentPage({ searchParams }: { searchParams: Promise<{ demo?: string }> }) {
  const { demo } = await searchParams
  const isDemo = demo === '1'
  const user = await getCurrentUser()

  let children: ChildProfile[] = []
  let parentName = 'Demo ota-ona'

  if (isDemo) {
    const group = getDemoGroup()
    if (!group) redirect('/demo')
    children = getGroupChildren(group.id)
  } else {
    if (!user) redirect('/auth')
    if (user.role !== 'PARENT') redirect(ROLE_HOME[user.role])
    children = getChildrenForParent(user.id)
    parentName = user.fullName
  }

  const attemptsByChild: Record<string, AttemptWithEpisode[]> = {}
  const scoresByChild: Record<string, GameScore[]> = {}
  for (const child of children) {
    attemptsByChild[child.id] = getAttemptsForChild(child.id, 40)
    scoresByChild[child.id] = getGameScoresForChild(child.id, 10)
  }

  const shellUser: { fullName: string; role: Role } = user
    ? { fullName: user.fullName, role: user.role }
    : { fullName: 'Demo ota-ona', role: 'PARENT' }

  return (
    <AppShell user={shellUser} nav={NAV} demo={isDemo}>
      <ParentClient
        parentName={parentName}
        children={children}
        attemptsByChild={attemptsByChild}
        scoresByChild={scoresByChild}
        episodes={listEpisodes(true)}
        demo={isDemo}
      />
    </AppShell>
  )
}
