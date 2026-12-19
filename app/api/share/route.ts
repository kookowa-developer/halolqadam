import { NextResponse } from 'next/server'
import { randomBytes } from 'node:crypto'
import { getCurrentUser } from '@/lib/auth'
import { logAudit, newId, nowIso, run } from '@/lib/db'
import { getDemoGroup, getEpisode, getGroupForTeacher } from '@/lib/queries'
import { firstError, shareSchema } from '@/lib/validation'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const parsed = shareSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 })
  }

  const user = await getCurrentUser()
  let group: { id: string; name: string } | undefined

  if (parsed.data.demo) {
    group = getDemoGroup()
    if (!group) {
      return NextResponse.json({ error: 'Demo guruh topilmadi. Avval demo ma’lumotlarni to‘ldiring.' }, { status: 404 })
    }
  } else {
    if (!user || user.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Faqat tarbiyachi havola yarata oladi.' }, { status: 403 })
    }
    group = getGroupForTeacher(user.id)
    if (!group) {
      return NextResponse.json({ error: 'Sizga hali guruh biriktirilmagan. Bog‘cha kodi bilan ro‘yxatdan o‘ting.' }, { status: 400 })
    }
  }

  const episode = getEpisode(parsed.data.episode_id)
  if (!episode) {
    return NextResponse.json({ error: 'Epizod topilmadi.' }, { status: 404 })
  }

  const token = randomBytes(8).toString('hex')
  const expiresAt = new Date(Date.now() + parsed.data.hours * 60 * 60 * 1000).toISOString()
  run(
    'INSERT INTO share_links (id, group_id, episode_id, token, expires_at, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    newId(),
    group.id,
    episode.id,
    token,
    expiresAt,
    user?.id ?? null,
    nowIso(),
  )
  logAudit(
    user ?? { id: 'demo', fullName: 'Taqdimot rejimi' },
    'SHARE',
    'share_link',
    token,
    `${group.name} · ${episode.title} · ${parsed.data.hours} soat`,
  )

  return NextResponse.json({ ok: true, token, path: `/share/${token}`, expiresAt })
}
