'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, KeyRound, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function JoinGroupForm() {
  const router = useRouter()
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/groups/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invite_code: code }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Guruhga qo‘shilmadi.')
        return
      }
      router.refresh()
    } catch {
      setError('Server bilan aloqa uzildi.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 flex max-w-sm flex-col gap-3">
      <Label htmlFor="join-code">Bog‘cha kodi</Label>
      <div className="flex gap-2">
        <Input
          id="join-code"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="QUYOSH24"
          className="h-11 rounded-xl uppercase"
          required
        />
        <Button type="submit" disabled={loading} className="h-11 shrink-0 rounded-full px-5 font-semibold">
          {loading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <KeyRound className="size-4" aria-hidden="true" />}
          Biriktirish
        </Button>
      </div>
      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-semibold text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </form>
  )
}
