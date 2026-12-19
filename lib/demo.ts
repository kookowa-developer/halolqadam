import { randomBytes } from 'node:crypto'
import { all, get, hashPassword, logAudit, newId, nowIso, run } from './db'
import { listEpisodes } from './queries'

export const DEMO_INVITE_CODE = 'DEMO2026'

function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function ensureUser(fullName: string, email: string, role: 'PARENT' | 'TEACHER') {
  const existing = get<{ id: string }>('SELECT id FROM profiles WHERE email = ?', email)
  if (existing) return existing.id
  const id = newId()
  run(
    'INSERT INTO profiles (id, full_name, email, phone, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    id,
    fullName,
    email,
    null,
    hashPassword('halol123'),
    nowIso(),
  )
  run('INSERT INTO user_roles (user_id, role) VALUES (?, ?)', id, role)
  return id
}

export interface DemoSummary {
  groupId: string
  groupName: string
  kindergartenName: string
  childId: string
  children: number
  attempts: number
  fairPercent: number
  shareToken: string
  shareExpiresAt: string
}

export function seedDemoData(): DemoSummary {
  const now = new Date()
  const nowStr = now.toISOString()

  let kg = get<{ id: string; name: string }>('SELECT id, name FROM kindergartens WHERE invite_code = ?', DEMO_INVITE_CODE)
  if (!kg) {
    const id = newId()
    run(
      'INSERT INTO kindergartens (id, name, district, type, invite_code, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      id,
      'HalolQadam Demo bog‘chasi',
      'Yunusobod tumani',
      'PRIVATE',
      DEMO_INVITE_CODE,
      nowStr,
    )
    kg = { id, name: 'HalolQadam Demo bog‘chasi' }
  }

  const teacherId = ensureUser('Zilola Demo tarbiyachi', 'demo-tarbiyachi@halolqadam.uz', 'TEACHER')
  const parentId = ensureUser('Demo ota-ona', 'demo-ota@halolqadam.uz', 'PARENT')

  let group = get<{ id: string; name: string }>('SELECT id, name FROM groups WHERE kindergarten_id = ? AND name = ?', kg.id, 'Yulduzcha guruhi')
  if (!group) {
    const id = newId()
    run('INSERT INTO groups (id, kindergarten_id, name, teacher_id, created_at) VALUES (?, ?, ?, ?, ?)', id, kg.id, 'Yulduzcha guruhi', teacherId, nowStr)
    group = { id, name: 'Yulduzcha guruhi' }
  } else {
    run('UPDATE groups SET teacher_id = ? WHERE id = ?', teacherId, group.id)
  }

  const oldChildren = all<{ id: string }>('SELECT id FROM child_profiles WHERE group_id = ?', group.id)
  for (const child of oldChildren) {
    run('DELETE FROM attempts WHERE child_id = ?', child.id)
    run('DELETE FROM game_scores WHERE child_id = ?', child.id)
  }
  run('DELETE FROM child_profiles WHERE group_id = ?', group.id)
  run('DELETE FROM share_links WHERE group_id = ?', group.id)

  const episodes = listEpisodes(true)
  if (episodes.length === 0) throw new Error('Avval kamida bitta epizod bo‘lishi kerak.')

  const rand = mulberry32(20261219)
  const kids: { nickname: string; age: number; avatar: string }[] = [
    { nickname: 'Aziz', age: 5, avatar: 'star' },
    { nickname: 'Oysha', age: 6, avatar: 'sun' },
    { nickname: 'Bekzod', age: 4, avatar: 'rocket' },
    { nickname: 'Dilnoza', age: 5, avatar: 'heart' },
    { nickname: 'Elyor', age: 6, avatar: 'cloud' },
    { nickname: 'Farida', age: 4, avatar: 'leaf' },
    { nickname: 'G‘ayrat', age: 5, avatar: 'rocket' },
    { nickname: 'Hilola', age: 6, avatar: 'sun' },
  ]

  let totalAttempts = 0
  let totalFair = 0
  let azizId = ''

  kids.forEach((kid, kidIndex) => {
    const childId = newId()
    if (kid.nickname === 'Aziz') azizId = childId
    run(
      'INSERT INTO child_profiles (id, parent_id, user_id, group_id, nickname, age, avatar_id, stars_count, screen_limit_min, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      childId,
      kid.nickname === 'Aziz' ? parentId : null,
      null,
      group!.id,
      kid.nickname,
      kid.age,
      kid.avatar,
      0,
      20,
      nowStr,
    )

    let stars = 0
    const attemptCount = 12 + Math.floor(rand() * 8)
    for (let i = 0; i < attemptCount; i++) {
      const progress = i / Math.max(1, attemptCount - 1)
      const daysAgo = Math.round((1 - progress) * 150 + rand() * 3)
      const created = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000 - Math.floor(rand() * 6) * 60 * 60 * 1000)
      const episode = episodes[Math.floor(rand() * episodes.length)]
      const fairChance = 0.52 + progress * 0.36 + (kidIndex % 3) * 0.02
      const isFair = rand() < fairChance
      const chosen = isFair ? episode.fair_option : episode.fair_option === 'A' ? 'B' : 'A'
      const earned = isFair ? 3 : 1
      stars += earned
      totalAttempts += 1
      if (isFair) totalFair += 1
      run(
        'INSERT INTO attempts (id, child_id, episode_id, chosen_option, is_fair, stars_earned, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        newId(),
        childId,
        episode.id,
        chosen,
        isFair ? 1 : 0,
        earned,
        created.toISOString(),
      )
    }
    run('UPDATE child_profiles SET stars_count = ? WHERE id = ?', stars, childId)

    for (const gameKey of ['fair-sort', 'queue-order']) {
      const max = gameKey === 'fair-sort' ? 6 : 4
      const score = Math.max(1, max - Math.floor(rand() * 3))
      const created = new Date(now.getTime() - Math.floor(rand() * 20) * 24 * 60 * 60 * 1000)
      run(
        'INSERT INTO game_scores (id, child_id, game_key, score, max_score, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        newId(),
        childId,
        gameKey,
        score,
        max,
        created.toISOString(),
      )
    }
  })

  const token = randomBytes(8).toString('hex')
  const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString()
  run(
    'INSERT INTO share_links (id, group_id, episode_id, token, expires_at, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    newId(),
    group.id,
    episodes[0].id,
    token,
    expiresAt,
    teacherId,
    nowStr,
  )

  logAudit(
    { id: 'demo', fullName: 'Taqdimot rejimi' },
    'DEMO_SEED',
    'demo',
    group.id,
    `${kids.length} bola, ${totalAttempts} urinish, ${Math.round((totalFair / Math.max(1, totalAttempts)) * 100)}% adolatli tanlov`,
  )

  return {
    groupId: group.id,
    groupName: group.name,
    kindergartenName: kg.name,
    childId: azizId,
    children: kids.length,
    attempts: totalAttempts,
    fairPercent: Math.round((totalFair / Math.max(1, totalAttempts)) * 100),
    shareToken: token,
    shareExpiresAt: expiresAt,
  }
}
