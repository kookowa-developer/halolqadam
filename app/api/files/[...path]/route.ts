import { createReadStream } from 'node:fs'
import fs from 'node:fs/promises'
import path from 'node:path'
import { Readable } from 'node:stream'
import { NextResponse } from 'next/server'
import { UPLOAD_DIR } from '@/lib/db'

export const runtime = 'nodejs'

const MIME: Record<string, string> = {
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  ogv: 'video/ogg',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  m4a: 'audio/mp4',
  ogg: 'audio/ogg',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
}

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params
  const relative = segments.join('/')
  const target = path.resolve(UPLOAD_DIR, relative)

  if (!target.startsWith(path.resolve(UPLOAD_DIR) + path.sep)) {
    return NextResponse.json({ error: 'Ruxsat etilmagan yo‘l.' }, { status: 400 })
  }

  let stat
  try {
    stat = await fs.stat(target)
  } catch {
    return NextResponse.json({ error: 'Fayl topilmadi.' }, { status: 404 })
  }
  if (!stat.isFile()) {
    return NextResponse.json({ error: 'Fayl topilmadi.' }, { status: 404 })
  }

  const ext = path.extname(target).slice(1).toLowerCase()
  const contentType = MIME[ext] ?? 'application/octet-stream'
  const range = request.headers.get('range')

  if (range) {
    const match = /bytes=(\d*)-(\d*)/.exec(range)
    if (match) {
      const start = match[1] ? Number(match[1]) : 0
      const end = match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1
      if (Number.isNaN(start) || start > end || start >= stat.size) {
        return new NextResponse(null, { status: 416, headers: { 'Content-Range': `bytes */${stat.size}` } })
      }
      const length = end - start + 1
      const handle = await fs.open(target, 'r')
      const buffer = Buffer.alloc(length)
      await handle.read(buffer, 0, length, start)
      await handle.close()
      return new NextResponse(new Uint8Array(buffer), {
        status: 206,
        headers: {
          'Content-Type': contentType,
          'Content-Length': String(length),
          'Content-Range': `bytes ${start}-${end}/${stat.size}`,
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'public, max-age=3600',
        },
      })
    }
  }

  const stream = Readable.toWeb(createReadStream(target)) as ReadableStream
  return new NextResponse(stream, {
    headers: {
      'Content-Type': contentType,
      'Content-Length': String(stat.size),
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
