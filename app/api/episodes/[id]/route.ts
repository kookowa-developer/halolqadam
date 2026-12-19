import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { logAudit, nowIso, run } from '@/lib/db'
import { getEpisode } from '@/lib/queries'
import { episodeSchema, firstError } from '@/lib/validation'

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Faqat admin epizodni tahrirlay oladi.' }, { status: 403 })
  }

  const { id } = await params
  const existing = getEpisode(id)
  if (!existing) {
    return NextResponse.json({ error: 'Epizod topilmadi.' }, { status: 404 })
  }

  const body = await request.json().catch(() => null)
  const parsed = episodeSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 })
  }

  const data = parsed.data
  run(
    `UPDATE episodes SET title = ?, topic = ?, age_min = ?, age_max = ?, base_video_url = ?, choice_a_label = ?, choice_a_video_url = ?,
       choice_b_label = ?, choice_b_video_url = ?, pause_at_sec = ?, fair_option = ?, parent_questions_json = ?, home_task_text = ?,
       cover_image = ?, is_published = ?, updated_at = ? WHERE id = ?`,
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
    nowIso(),
    id,
  )

  logAudit(user, 'UPDATE', 'episode', id, data.title)
  return NextResponse.json({ ok: true, episode: getEpisode(id) })
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Faqat admin epizodni o‘chira oladi.' }, { status: 403 })
  }

  const { id } = await params
  const existing = getEpisode(id)
  if (!existing) {
    return NextResponse.json({ error: 'Epizod topilmadi.' }, { status: 404 })
  }

  run('DELETE FROM episodes WHERE id = ?', id)
  logAudit(user, 'DELETE', 'episode', id, existing.title)
  return NextResponse.json({ ok: true })
}
