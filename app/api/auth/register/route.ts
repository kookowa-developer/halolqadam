import { NextResponse } from 'next/server'
import { get, hashPassword, newId, nowIso, run } from '@/lib/db'
import { createSession, setSessionCookie } from '@/lib/auth'
import { firstError, registerSchema } from '@/lib/validation'
import { ROLE_HOME } from '@/lib/types'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const parsed = registerSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 })
  }

  const { fullName, identifier, password, role, inviteCode, childName, childAge } = parsed.data
  const isEmail = identifier.includes('@')
  const email = isEmail ? identifier.toLowerCase() : null
  const phone = isEmail ? null : identifier

  const existing = get<{ id: string }>(
    'SELECT id FROM profiles WHERE lower(email) = lower(?) OR phone = ?',
    email ?? '',
    phone ?? '',
  )
  if (existing) {
    return NextResponse.json({ error: 'Bu email yoki telefon allaqachon ro‘yxatdan o‘tgan. Kirish bo‘limidan foydalaning.' }, { status: 409 })
  }

  let groupId: string | null = null
  if (inviteCode) {
    const group = get<{ id: string }>(
      `SELECT g.id FROM groups g JOIN kindergartens k ON k.id = g.kindergarten_id WHERE upper(k.invite_code) = upper(?) LIMIT 1`,
      inviteCode,
    )
    if (!group) {
      return NextResponse.json({ error: 'Bog‘cha kodi topilmadi. Kodni tekshirib qayta kiriting yoki bo‘sh qoldiring.' }, { status: 400 })
    }
    groupId = group.id
  }

  const userId = newId()
  const now = nowIso()
  run(
    'INSERT INTO profiles (id, full_name, email, phone, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    userId,
    fullName,
    email,
    phone,
    hashPassword(password),
    now,
  )
  run('INSERT INTO user_roles (user_id, role) VALUES (?, ?)', userId, role)

  if (role === 'TEACHER' && groupId) {
    run('UPDATE groups SET teacher_id = ? WHERE id = ?', userId, groupId)
  }

  if (role === 'PARENT' && groupId) {
    run(
      'INSERT INTO child_profiles (id, parent_id, user_id, group_id, nickname, age, avatar_id, stars_count, screen_limit_min, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      newId(),
      userId,
      null,
      groupId,
      childName || fullName.split(' ')[0],
      childAge ?? 5,
      'star',
      0,
      20,
      now,
    )
  }

  const session = createSession(userId)
  await setSessionCookie(session.token, session.expiresAt)
  return NextResponse.json({ ok: true, role, redirect: ROLE_HOME[role] })
}
