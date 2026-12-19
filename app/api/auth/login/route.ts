import { NextResponse } from 'next/server'
import { get, verifyPassword } from '@/lib/db'
import { createSession, setSessionCookie } from '@/lib/auth'
import { firstError, loginSchema } from '@/lib/validation'
import { ROLE_HOME, type Role } from '@/lib/types'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const parsed = loginSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 })
  }

  const { identifier, password } = parsed.data
  const row = get<{ id: string; password_hash: string; role: Role }>(
    `SELECT p.id, p.password_hash, r.role
     FROM profiles p JOIN user_roles r ON r.user_id = p.id
     WHERE lower(p.email) = lower(?) OR p.phone = ?`,
    identifier,
    identifier,
  )

  if (!row || !verifyPassword(password, row.password_hash)) {
    return NextResponse.json({ error: 'Email/telefon yoki parol noto‘g‘ri.' }, { status: 401 })
  }

  const session = createSession(row.id)
  await setSessionCookie(session.token, session.expiresAt)
  return NextResponse.json({ ok: true, role: row.role, redirect: ROLE_HOME[row.role] })
}
