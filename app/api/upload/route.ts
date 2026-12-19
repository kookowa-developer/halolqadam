import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { logAudit } from '@/lib/db'
import { EPISODES_BUCKET, storageProvider, uploadEpisodeFile, validateUpload } from '@/lib/storage'

export const runtime = 'nodejs'
export const maxDuration = 60

export async function GET() {
  return NextResponse.json({ bucket: EPISODES_BUCKET, provider: storageProvider() })
}

export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Faqat admin video yuklashi mumkin.' }, { status: 403 })
  }

  const form = await request.formData().catch(() => null)
  const file = form?.get('file')
  const kind = String(form?.get('kind') ?? 'video')

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Fayl tanlanmadi.' }, { status: 400 })
  }

  const problem = validateUpload(file)
  if (problem) {
    return NextResponse.json({ error: problem }, { status: 400 })
  }

  try {
    const result = await uploadEpisodeFile(file, kind)
    logAudit(user, 'UPLOAD', 'storage', result.path, `${file.name} (${(file.size / 1024 / 1024).toFixed(1)} MB) → ${EPISODES_BUCKET}`)
    return NextResponse.json({ ok: true, url: result.url, provider: result.provider, name: file.name, size: file.size })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Yuklashda xatolik yuz berdi.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
