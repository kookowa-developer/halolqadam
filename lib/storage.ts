import fs from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { UPLOAD_DIR } from './db'

export const EPISODES_BUCKET = 'episodes'

const VIDEO_EXT = ['mp4', 'webm', 'mov', 'm4v', 'ogv']
const AUDIO_EXT = ['mp3', 'wav', 'm4a', 'ogg']
const MAX_BYTES = 500 * 1024 * 1024

function supabaseConfig() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  return url && key ? { url: url.replace(/\/$/, ''), key } : null
}

export function storageProvider(): 'supabase' | 'local' {
  return supabaseConfig() ? 'supabase' : 'local'
}

export function extensionOf(filename: string) {
  const ext = filename.split('.').pop()?.toLowerCase() ?? ''
  return /^[a-z0-9]{2,5}$/.test(ext) ? ext : ''
}

export function validateUpload(file: File) {
  const ext = extensionOf(file.name)
  const isVideo = file.type.startsWith('video/') || VIDEO_EXT.includes(ext)
  const isAudio = file.type.startsWith('audio/') || AUDIO_EXT.includes(ext)
  if (!isVideo && !isAudio) return 'Faqat video yoki audio fayl yuklash mumkin.'
  if (file.size > MAX_BYTES) return 'Fayl hajmi 500 MB dan oshmasligi kerak.'
  if (file.size === 0) return 'Fayl bo‘sh.'
  return null
}

async function ensureBucket(url: string, key: string) {
  const res = await fetch(`${url}/storage/v1/bucket`, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      id: EPISODES_BUCKET,
      name: EPISODES_BUCKET,
      public: true,
      file_size_limit: MAX_BYTES,
      allowed_mime_types: ['video/*', 'audio/*'],
    }),
  })
  if (res.ok) return
  const text = await res.text()
  if (res.status === 409 || /already exists|Duplicate/i.test(text)) return
  throw new Error(`Supabase Storage bucket yaratilmadi: ${text.slice(0, 200)}`)
}

export async function uploadEpisodeFile(file: File, kind: string) {
  const ext = extensionOf(file.name) || (file.type.startsWith('audio/') ? 'mp3' : 'mp4')
  const safeKind = kind.replace(/[^a-z0-9-]/gi, '').toLowerCase() || 'video'
  const filename = `${safeKind}-${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`
  const buffer = Buffer.from(await file.arrayBuffer())
  const config = supabaseConfig()

  if (config) {
    await ensureBucket(config.url, config.key)
    const objectPath = `episodes/${filename}`
    const res = await fetch(`${config.url}/storage/v1/object/${EPISODES_BUCKET}/${objectPath}`, {
      method: 'POST',
      headers: {
        apikey: config.key,
        Authorization: `Bearer ${config.key}`,
        'Content-Type': file.type || 'application/octet-stream',
        'x-upsert': 'true',
        'cache-control': '3600',
      },
      body: new Uint8Array(buffer),
    })
    if (!res.ok) {
      const text = await res.text()
      throw new Error(`Supabase Storage’ga yuklanmadi: ${text.slice(0, 200)}`)
    }
    return {
      url: `${config.url}/storage/v1/object/public/${EPISODES_BUCKET}/${objectPath}`,
      provider: 'supabase' as const,
      path: objectPath,
    }
  }

  const dir = path.join(UPLOAD_DIR, EPISODES_BUCKET)
  await fs.mkdir(dir, { recursive: true })
  await fs.writeFile(path.join(dir, filename), buffer)
  return {
    url: `/api/files/${EPISODES_BUCKET}/${filename}`,
    provider: 'local' as const,
    path: `${EPISODES_BUCKET}/${filename}`,
  }
}
