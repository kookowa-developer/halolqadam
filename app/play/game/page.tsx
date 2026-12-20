import { GameClient } from '@/components/play/game-client'
import { getCurrentUser } from '@/lib/auth'
import { resolvePlayChild } from '@/lib/play'
import { isGameKey } from '@/lib/play/games'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Mini o‘yinlar' }
export default async function GamePage({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string; child?: string; start?: string; voice?: string }>
}) {
  const { demo, child, start, voice } = await searchParams
  const user = await getCurrentUser()
  const { child: profile } = resolvePlayChild(user, { childId: child, demo: demo === '1' })
  const initialGame = isGameKey(start) ? start : null
  const autoListen = voice === '1' && !initialGame

  return <GameClient child={profile} demo={demo === '1'} initialGame={initialGame} autoListen={autoListen} />
}
