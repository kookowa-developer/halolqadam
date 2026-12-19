import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { get, logAudit, newId, nowIso, run } from '@/lib/db'
import { getEpisode, listEpisodes } from '@/lib/queries'
import { episodeSchema, firstError } from '@/lib/validation'

export async function GET() {
  return NextResponse.json({ episodes: listEpisodes(false) })
}

export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Faqat admin epizod qo‘sha oladi.' }, { status: 403 })
  }

  const body = await request.json().catch(() => null)
  const parsed = episodeSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 })
  }

  const data = parsed.data
  const id = newId()
  const now = nowIso()
  const order = Number(get<{ m: number }>('SELECT COALESCE(MAX(sort_order), 0) AS m FROM episodes')?.m ?? 0) + 1

  run(
    `INSERT INTO episodes (id, title, topic, age_min, age_max, base_video_url, choice_a_label, choice_a_video_url, choice_b_label, choice_b_video_url, pause_at_sec, fair_option, parent_questions_json, home_task_text, cover_image, is_published, sort_order, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    data.title,
    data.topic,
    data.age_min,
    data.age_max,
    data.base_video_url || null,
    data.choice_a_label,
    data.choice_a_video_url || null,
    data.choice_b_label,
    data.choice_b_video_url || null,
    data.pause_at_sec,
    data.fair_option,
    JSON.stringify(data.parent_questions.filter(Boolean)),
    data.home_task_text || '',
    data.cover_image || null,
    data.is_published ? 1 : 0,
    order,
    now,
    now,
  )

  logAudit(user, 'CREATE', 'episode', id, data.title)
  return NextResponse.json({ ok: true, episode: getEpisode(id) })
}
