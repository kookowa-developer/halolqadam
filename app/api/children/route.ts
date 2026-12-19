import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { get, newId, nowIso, run } from '@/lib/db'
import { getChild } from '@/lib/queries'
import { childSchema, childUpdateSchema, firstError } from '@/lib/validation'

export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'PARENT') {
    return NextResponse.json({ error: 'Faqat ota-ona farzand qo‘sha oladi.' }, { status: 403 })
  }

  const body = await request.json().catch(() => null)
  const parsed = childSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 })
  }

  const { nickname, age, avatar_id, screen_limit_min, invite_code } = parsed.data
  let groupId: string | null = null
  if (invite_code) {
    const group = get<{ id: string }>(
      `SELECT g.id FROM groups g JOIN kindergartens k ON k.id = g.kindergarten_id WHERE upper(k.invite_code) = upper(?) LIMIT 1`,
      invite_code,
    )
    if (!group) {
      return NextResponse.json({ error: 'Bog‘cha kodi topilmadi. Kodni tekshirib qayta kiriting.' }, { status: 400 })
    }
    groupId = group.id
  }

  const id = newId()
  run(
    'INSERT INTO child_profiles (id, parent_id, user_id, group_id, nickname, age, avatar_id, stars_count, screen_limit_min, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    id,
    user.id,
    null,
    groupId,
    nickname,
    age,
    avatar_id,
    0,
    screen_limit_min,
    nowIso(),
  )

  return NextResponse.json({ ok: true, child: getChild(id) })
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'PARENT') {
    return NextResponse.json({ error: 'Faqat ota-ona sozlamani o‘zgartiradi.' }, { status: 403 })
  }

  const body = await request.json().catch(() => null)
  const parsed = childUpdateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 })
  }

  const child = getChild(parsed.data.id)
  if (!child || child.parent_id !== user.id) {
    return NextResponse.json({ error: 'Farzand topilmadi.' }, { status: 404 })
  }

  run('UPDATE child_profiles SET screen_limit_min = ? WHERE id = ?', parsed.data.screen_limit_min, child.id)
  return NextResponse.json({ ok: true })
}
