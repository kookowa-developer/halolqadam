import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { randomBytes } from 'node:crypto'
import { get, run, nowIso } from './db'
import { ROLE_HOME, type Role, type SessionUser } from './types'

const COOKIE_NAME = 'hq_session'
const SESSION_DAYS = 30

export function createSession(userId: string) {
  const token = randomBytes(32).toString('hex')
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000)
  run('INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)', token, userId, expires.toISOString(), nowIso())
  return { token, expiresAt: expires }
}

export async function setSessionCookie(token: string, expiresAt: Date) {
  const jar = await cookies()
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  })
}

export async function clearSessionCookie() {
  const jar = await cookies()
  const token = jar.get(COOKIE_NAME)?.value
  if (token) run('DELETE FROM sessions WHERE token = ?', token)
  jar.delete(COOKIE_NAME)
}

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies()
  const token = jar.get(COOKIE_NAME)?.value
  if (!token) return null
  const row = get<{
    id: string
    full_name: string
    email: string | null
    phone: string | null
    role: Role
    expires_at: string
  }>(
    `SELECT p.id, p.full_name, p.email, p.phone, r.role, s.expires_at
     FROM sessions s
     JOIN profiles p ON p.id = s.user_id
     JOIN user_roles r ON r.user_id = p.id
     WHERE s.token = ?`,
    token,
  )
  if (!row) return null
  if (new Date(row.expires_at).getTime() < Date.now()) {
    run('DELETE FROM sessions WHERE token = ?', token)
    return null
  }
  return { id: row.id, fullName: row.full_name, email: row.email, phone: row.phone, role: row.role }
})

export async function requireUser(roles?: Role[]): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) redirect('/auth')
  if (roles && !roles.includes(user.role)) redirect(ROLE_HOME[user.role])
  return user
}

export function roleHome(role: Role) {
  return ROLE_HOME[role]
}
