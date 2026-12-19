import { all, get } from './db'
import {
  TOPICS,
  TOPIC_LABELS,
  type AttemptWithEpisode,
  type ChildProfile,
  type Episode,
  type GameScore,
  type PublicStats,
  type ShareLink,
  type Topic,
} from './types'

export function listEpisodes(publishedOnly = false): Episode[] {
  return all<Episode>(
    `SELECT * FROM episodes ${publishedOnly ? 'WHERE is_published = 1' : ''} ORDER BY sort_order ASC, created_at ASC`,
  )
}

export function getEpisode(id: string): Episode | undefined {
  return get<Episode>('SELECT * FROM episodes WHERE id = ?', id)
}

export function getChildrenForParent(parentId: string): ChildProfile[] {
  return all<ChildProfile>('SELECT * FROM child_profiles WHERE parent_id = ? ORDER BY created_at ASC', parentId)
}

export function getChildForUser(userId: string): ChildProfile | undefined {
  return get<ChildProfile>('SELECT * FROM child_profiles WHERE user_id = ?', userId)
}

export function getChild(id: string): ChildProfile | undefined {
  return get<ChildProfile>('SELECT * FROM child_profiles WHERE id = ?', id)
}

export function getAttemptsForChild(childId: string, limit = 50): AttemptWithEpisode[] {
  return all<AttemptWithEpisode>(
    `SELECT a.*, e.title AS episode_title, e.topic AS episode_topic
     FROM attempts a JOIN episodes e ON e.id = a.episode_id
     WHERE a.child_id = ? ORDER BY a.created_at DESC LIMIT ?`,
    childId,
    limit,
  )
}

export function getGameScoresForChild(childId: string, limit = 20): GameScore[] {
  return all<GameScore>('SELECT * FROM game_scores WHERE child_id = ? ORDER BY created_at DESC LIMIT ?', childId, limit)
}

export function getGroupForTeacher(teacherId: string) {
  return get<{ id: string; name: string; kindergarten_id: string; kg_name: string; district: string; invite_code: string }>(
    `SELECT g.id, g.name, g.kindergarten_id, k.name AS kg_name, k.district, k.invite_code
     FROM groups g JOIN kindergartens k ON k.id = g.kindergarten_id
     WHERE g.teacher_id = ? LIMIT 1`,
    teacherId,
  )
}

export function getGroupChildren(groupId: string): ChildProfile[] {
  return all<ChildProfile>('SELECT * FROM child_profiles WHERE group_id = ? ORDER BY stars_count DESC, nickname ASC', groupId)
}

export function getShareLinksForGroup(groupId: string) {
  return all<ShareLink & { episode_title: string | null }>(
    `SELECT s.*, e.title AS episode_title FROM share_links s
     LEFT JOIN episodes e ON e.id = s.episode_id
     WHERE s.group_id = ? ORDER BY s.created_at DESC LIMIT 10`,
    groupId,
  )
}

export function getShareByToken(token: string) {
  return get<{
    id: string
    token: string
    expires_at: string
    group_id: string
    group_name: string
    kg_name: string
    episode_id: string | null
    episode_title: string | null
    episode_topic: Topic | null
  }>(
    `SELECT s.id, s.token, s.expires_at, s.group_id, g.name AS group_name, k.name AS kg_name,
            s.episode_id, e.title AS episode_title, e.topic AS episode_topic
     FROM share_links s
     JOIN groups g ON g.id = s.group_id
     JOIN kindergartens k ON k.id = g.kindergarten_id
     LEFT JOIN episodes e ON e.id = s.episode_id
     WHERE s.token = ?`,
    token,
  )
}

const MONTH_LABELS = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyn', 'Iyl', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek']

export function getPublicStats(): PublicStats {
  const totals = get<{ children: number; kindergartens: number; attempts: number; fair: number; stars: number; episodes: number }>(
    `SELECT
       (SELECT COUNT(*) FROM child_profiles) AS children,
       (SELECT COUNT(*) FROM kindergartens) AS kindergartens,
       (SELECT COUNT(*) FROM attempts) AS attempts,
       (SELECT COALESCE(SUM(is_fair), 0) FROM attempts) AS fair,
       (SELECT COALESCE(SUM(stars_earned), 0) FROM attempts) AS stars,
       (SELECT COUNT(*) FROM episodes WHERE is_published = 1) AS episodes`,
  )!

  const topicRows = all<{ topic: Topic; attempts: number; fair: number }>(
    `SELECT e.topic AS topic, COUNT(*) AS attempts, COALESCE(SUM(a.is_fair), 0) AS fair
     FROM attempts a JOIN episodes e ON e.id = a.episode_id GROUP BY e.topic`,
  )
  const byTopic = TOPICS.map((topic) => {
    const row = topicRows.find((r) => r.topic === topic)
    return {
      topic,
      label: TOPIC_LABELS[topic],
      attempts: row?.attempts ?? 0,
      fairPercent: row && row.attempts > 0 ? Math.round((row.fair / row.attempts) * 100) : 0,
    }
  })

  const monthRows = all<{ ym: string; attempts: number; fair: number }>(
    `SELECT substr(created_at, 1, 7) AS ym, COUNT(*) AS attempts, COALESCE(SUM(is_fair), 0) AS fair
     FROM attempts GROUP BY ym ORDER BY ym ASC`,
  )
  const monthly: PublicStats['monthly'] = []
  const now = new Date()
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const row = monthRows.find((r) => r.ym === ym)
    monthly.push({
      month: ym,
      label: MONTH_LABELS[d.getMonth()],
      attempts: row?.attempts ?? 0,
      fairPercent: row && row.attempts > 0 ? Math.round((row.fair / row.attempts) * 100) : 0,
    })
  }

  return {
    children: totals.children,
    kindergartens: totals.kindergartens,
    attempts: totals.attempts,
    fairPercent: totals.attempts > 0 ? Math.round((totals.fair / totals.attempts) * 100) : 0,
    stars: totals.stars,
    episodes: totals.episodes,
    byTopic,
    monthly,
  }
}

export function getDemoGroup() {
  return get<{ id: string; name: string; kindergarten_id: string; kg_name: string; invite_code: string }>(
    `SELECT g.id, g.name, g.kindergarten_id, k.name AS kg_name, k.invite_code
     FROM groups g JOIN kindergartens k ON k.id = g.kindergarten_id
     WHERE k.invite_code = 'DEMO2026' LIMIT 1`,
  )
}

export function getDemoChild() {
  return get<ChildProfile>(
    `SELECT c.* FROM child_profiles c
     JOIN groups g ON g.id = c.group_id
     JOIN kindergartens k ON k.id = g.kindergarten_id
     WHERE k.invite_code = 'DEMO2026' AND c.nickname = 'Aziz' LIMIT 1`,
  )
}

export function getDemoShareToken() {
  const group = getDemoGroup()
  if (!group) return null
  const row = get<{ token: string }>(
    `SELECT token FROM share_links WHERE group_id = ? AND expires_at > ? ORDER BY created_at DESC LIMIT 1`,
    group.id,
    new Date().toISOString(),
  )
  return row?.token ?? null
}
