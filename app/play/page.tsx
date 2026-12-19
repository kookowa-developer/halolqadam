import { PlayClient } from '@/components/play/play-client'
import { getCurrentUser } from '@/lib/auth'
import { resolvePlayChild } from '@/lib/play'
import { listEpisodes } from '@/lib/queries'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Bola rejimi' }

export default async function PlayPage({
  searchParams,
}: {
  searchParams: Promise<{ episode?: string; demo?: string; child?: string }>
}) {
  const { episode, demo, child } = await searchParams
  const user = await getCurrentUser()
  const { child: profile, isGuest } = resolvePlayChild(user, { childId: child, demo: demo === '1' })
  const episodes = listEpisodes(true)

  return (
    <PlayClient
      episodes={episodes}
      child={profile}
      isGuest={isGuest}
      demo={demo === '1'}
      initialEpisodeId={episode}
    />
  )
}
