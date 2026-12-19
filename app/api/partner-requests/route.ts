import { NextResponse } from 'next/server'
import { newId, nowIso, run } from '@/lib/db'
import { firstError, partnerSchema } from '@/lib/validation'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const parsed = partnerSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 })
  }

  const data = parsed.data
  run(
    'INSERT INTO partner_requests (id, org_name, contact_name, email, phone, org_type, message, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    newId(),
    data.org_name,
    data.contact_name,
    data.email.toLowerCase(),
    data.phone || null,
    data.org_type,
    data.message || null,
    'NEW',
    nowIso(),
  )

  return NextResponse.json({ ok: true })
}
