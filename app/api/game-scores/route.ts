import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { newId, nowIso, run } from '@/lib/db'
import { resolvePlayChild } from '@/lib/play'
import { firstError, gameScoreSchema } from '@/lib/validation'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const parsed = gameScoreSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 })
  }

  const { game_key, score, max_score, child_id, demo } = parsed.data
  const user = await getCurrentUser()
  const { child } = resolvePlayChild(user, { childId: child_id, demo })

  run(
    'INSERT INTO game_scores (id, child_id, game_key, score, max_score, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    newId(),
    child.id,
    game_key,
    Math.min(score, max_score),
    max_score,
    nowIso(),
  )

  return NextResponse.json({ ok: true, childId: child.id })
}
