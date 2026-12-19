import { get, newId, nowIso, run } from './db'
import { getChild, getChildForUser, getChildrenForParent, getDemoChild } from './queries'
import type { ChildProfile, SessionUser } from './types'

function ensureGuestChild(): ChildProfile {
  const existing = get<ChildProfile>("SELECT * FROM child_profiles WHERE nickname = 'Mehmon bola' LIMIT 1")
  if (existing) return existing
  const group = get<{ id: string }>('SELECT id FROM groups ORDER BY created_at ASC LIMIT 1')
  const id = newId()
  run(
    'INSERT INTO child_profiles (id, parent_id, user_id, group_id, nickname, age, avatar_id, stars_count, screen_limit_min, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    id,
    null,
    null,
    group?.id ?? null,
    'Mehmon bola',
    5,
    'star',
    0,
    15,
    nowIso(),
  )
  return getChild(id)!
}

export function resolvePlayChild(
  user: SessionUser | null,
  options: { childId?: string | null; demo?: boolean } = {},
): { child: ChildProfile; isGuest: boolean } {
  if (options.demo) {
    const demoChild = getDemoChild()
    if (demoChild) return { child: demoChild, isGuest: false }
  }

  if (user?.role === 'CHILD') {
    const own = getChildForUser(user.id)
    if (own) return { child: own, isGuest: false }
  }

  if (user?.role === 'PARENT') {
    const children = getChildrenForParent(user.id)
    const picked = options.childId ? children.find((c) => c.id === options.childId) : children[0]
    if (picked) return { child: picked, isGuest: false }
  }

  if (user && (user.role === 'ADMIN' || user.role === 'TEACHER')) {
    if (options.childId) {
      const picked = getChild(options.childId)
      if (picked) return { child: picked, isGuest: false }
    }
    const demoChild = getDemoChild()
    if (demoChild) return { child: demoChild, isGuest: false }
  }

  if (options.childId) {
    const picked = getChild(options.childId)
    if (picked) return { child: picked, isGuest: true }
  }

  return { child: ensureGuestChild(), isGuest: true }
}
