import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { newId, nowIso, run } from '@/lib/db'
import { resolvePlayChild } from '@/lib/play'
import { getEpisode } from '@/lib/queries'
import { attemptSchema, firstError } from '@/lib/validation'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const parsed = attemptSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 })
  }

  const { episode_id, chosen_option, child_id, demo } = parsed.data
  const episode = getEpisode(episode_id)
  if (!episode) {
    return NextResponse.json({ error: 'Epizod topilmadi.' }, { status: 404 })
  }

  const user = await getCurrentUser()
  const { child } = resolvePlayChild(user, { childId: child_id, demo })

  const isFair = chosen_option === episode.fair_option
  const starsEarned = isFair ? 3 : 1

  run(
    'INSERT INTO attempts (id, child_id, episode_id, chosen_option, is_fair, stars_earned, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    newId(),
    child.id,
    episode.id,
    chosen_option,
    isFair ? 1 : 0,
    starsEarned,
    nowIso(),
  )
  run('UPDATE child_profiles SET stars_count = stars_count + ? WHERE id = ?', starsEarned, child.id)

  return NextResponse.json({
    ok: true,
    isFair,
    starsEarned,
    fairOption: episode.fair_option,
    childId: child.id,
  })
}
