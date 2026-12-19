'use client'

import { useState } from 'react'
import { AlertCircle, CheckCircle2, Loader2, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

const ORG_TYPES = [
  { value: 'KINDERGARTEN', label: 'Bog‘cha (davlat yoki xususiy)' },
  { value: 'GOVERNMENT', label: 'Davlat tashkiloti' },
  { value: 'PRIVATE', label: 'Xususiy kompaniya' },
  { value: 'SPONSOR', label: 'Homiy' },
  { value: 'OTHER', label: 'Boshqa' },
]

export function PartnerForm() {
  const [form, setForm] = useState({
    org_name: '',
    contact_name: '',
    email: '',
    phone: '',
    org_type: 'KINDERGARTEN',
    message: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/partner-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Ariza yuborilmadi. Maydonlarni tekshirib qayta urinib ko‘ring.')
        return
      }
      setDone(true)
    } catch {
      setError('Server bilan aloqa uzildi. Qayta urinib ko‘ring.')
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return (
      <div className="flex flex-col items-center rounded-[2rem] bg-card p-8 text-center shadow-[0_24px_60px_-48px_var(--color-ink)] sm:p-10">
        <span className="flex size-16 items-center justify-center rounded-full bg-mint/40 text-mint-foreground">
          <CheckCircle2 className="size-8" aria-hidden="true" />
        </span>
        <h2 className="mt-5 text-2xl font-semibold text-ink">Arizangiz qabul qilindi!</h2>
        <p className="mt-3 max-w-md text-pretty leading-relaxed text-muted-foreground">
          Rahmat! Hamkorlik bo‘yicha mas’ul xodimimiz 2 ish kuni ichida siz bilan bog‘lanadi. Bog‘cha kodi va birinchi
          qadamlarni birga rejalashtiramiz.
        </p>
        <Button
          variant="outline"
          className="mt-6 h-11 rounded-full border-2 px-6 font-semibold"
          onClick={() => {
            setDone(false)
            setForm({ org_name: '', contact_name: '', email: '', phone: '', org_type: 'KINDERGARTEN', message: '' })
          }}
        >
          Yana ariza qoldirish
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="rounded-[2rem] bg-card p-6 shadow-[0_24px_60px_-48px_var(--color-ink)] sm:p-8" noValidate>
      <h2 className="text-2xl font-semibold text-ink">Hamkor bo‘lish arizasi</h2>
      <p className="mt-1.5 text-sm font-semibold text-muted-foreground">Maydonlarni to‘ldiring — biz siz bilan bog‘lanamiz.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2 sm:col-span-2">
          <Label htmlFor="org_name">Tashkilot nomi</Label>
          <Input
            id="org_name"
            value={form.org_name}
            onChange={(e) => setForm({ ...form, org_name: e.target.value })}
            placeholder="Masalan: 12-sonli bog‘cha"
            className="h-11 rounded-xl"
            required
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="contact_name">Mas’ul shaxs</Label>
          <Input
            id="contact_name"
            value={form.contact_name}
            onChange={(e) => setForm({ ...form, contact_name: e.target.value })}
            placeholder="Ism va familiya"
            className="h-11 rounded-xl"
            required
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="org_type">Tashkilot turi</Label>
          <select
            id="org_type"
            value={form.org_type}
            onChange={(e) => setForm({ ...form, org_type: e.target.value })}
            className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm font-semibold text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {ORG_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="nom@tashkilot.uz"
            className="h-11 rounded-xl"
            required
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="phone">
            Telefon <span className="font-normal text-muted-foreground">(ixtiyoriy)</span>
          </Label>
          <Input
            id="phone"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="+998 90 123 45 67"
            className="h-11 rounded-xl"
          />
        </div>
        <div className="flex flex-col gap-2 sm:col-span-2">
          <Label htmlFor="message">
            Xabar <span className="font-normal text-muted-foreground">(ixtiyoriy)</span>
          </Label>
          <Textarea
            id="message"
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            placeholder="Qanday hamkorlik qilmoqchisiz? Nechta guruh yoki bog‘cha?"
            className="min-h-28 rounded-xl"
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-4 flex items-start gap-2 rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-semibold text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      <Button type="submit" disabled={loading} className="mt-6 h-12 w-full rounded-full text-base font-semibold sm:w-auto sm:px-8">
        {loading ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Send className="size-5" aria-hidden="true" />}
        Arizani yuborish
      </Button>
    </form>
  )
}
