import { NextResponse } from 'next/server'
import { seedDemoData } from '@/lib/demo'

export async function POST() {
  try {
    const summary = seedDemoData()
    return NextResponse.json({ ok: true, summary })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Demo ma’lumotlarni tayyorlashda xatolik.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
