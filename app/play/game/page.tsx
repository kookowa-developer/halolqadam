import { GameClient } from '@/components/play/game-client'
import { getCurrentUser } from '@/lib/auth'
import { resolvePlayChild } from '@/lib/play'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Mini o‘yinlar' }

export default async function GamePage({ searchParams }: { searchParams: Promise<{ demo?: string; child?: string }> }) {
  const { demo, child } = await searchParams
  const user = await getCurrentUser()
  const { child: profile } = resolvePlayChild(user, { childId: child, demo: demo === '1' })

  return <GameClient child={profile} demo={demo === '1'} />
}
