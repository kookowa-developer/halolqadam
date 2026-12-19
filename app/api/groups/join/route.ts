import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { get, run } from '@/lib/db'

export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'TEACHER') {
    return NextResponse.json({ error: 'Faqat tarbiyachi guruhga biriktiriladi.' }, { status: 403 })
  }

  const body = await request.json().catch(() => null)
  const code = typeof body?.invite_code === 'string' ? body.invite_code.trim() : ''
  if (!code) {
    return NextResponse.json({ error: 'Bog‘cha kodini kiriting.' }, { status: 400 })
  }

  const group = get<{ id: string }>(
    `SELECT g.id FROM groups g JOIN kindergartens k ON k.id = g.kindergarten_id WHERE upper(k.invite_code) = upper(?) LIMIT 1`,
    code,
  )
  if (!group) {
    return NextResponse.json({ error: 'Bunday kodli bog‘cha topilmadi. Kodni tekshirib qayta kiriting.' }, { status: 404 })
  }

  run('UPDATE groups SET teacher_id = ? WHERE id = ?', user.id, group.id)
  return NextResponse.json({ ok: true })
}
