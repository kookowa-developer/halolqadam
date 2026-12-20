'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, ArrowRight, GraduationCap, HeartHandshake, Loader2, LogIn, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

type Mode = 'login' | 'register'
type Role = 'PARENT' | 'TEACHER'

const TEST_ACCOUNTS = [
  { label: 'Admin', identifier: 'admin@halolqadam.uz' },
  { label: 'Tarbiyachi', identifier: 'tarbiyachi@halolqadam.uz' },
  { label: 'Ota-ona', identifier: 'ota-ona@halolqadam.uz' },
  { label: 'Bola', identifier: 'bola@halolqadam.uz' },
]

export function AuthForm({ initialMode = 'login' }: { initialMode?: Mode }) {
  const router = useRouter()
  const [mode, setMode] = useState<Mode>(initialMode)
  const [role, setRole] = useState<Role>('PARENT')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [childName, setChildName] = useState('')
  const [childAge, setChildAge] = useState('5')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const payload =
        mode === 'login'
          ? { identifier, password }
          : { fullName, identifier, password, role, inviteCode, childName, childAge: Number(childAge) }
      const res = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Xatolik yuz berdi. Qayta urinib ko‘ring.')
        return
      }
      router.push(data.redirect ?? '/')
      router.refresh()
    } catch {
      setError('Server bilan aloqa uzildi. Internetni tekshirib qayta urinib ko‘ring.')
    } finally {
      setLoading(false)
    }
  }

  function fillTest(account: (typeof TEST_ACCOUNTS)[number]) {
    setMode('login')
    setIdentifier(account.identifier)
    setPassword('halol123')
    setError(null)
  }

  return (
    <div className="w-full max-w-md">
      <div className="rounded-[2rem] border border-border bg-card p-6 shadow-[0_30px_80px_-50px_var(--color-primary)] sm:p-8">
        <div className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1" role="tablist" aria-label="Kirish yoki ro‘yxatdan o‘tish">
          {(
            [
              { key: 'login', label: 'Kirish', icon: LogIn },
              { key: 'register', label: 'Ro‘yxatdan o‘tish', icon: UserPlus },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={mode === tab.key}
              data-voice={tab.key === 'login' ? 'kirish rejimi | kirish oynasi' : 'royxatdan otish rejimi | royxatdan otish oynasi'}
              onClick={() => {
                setMode(tab.key)
                setError(null)
              }}
              className={cn(
                'inline-flex h-10 items-center justify-center gap-2 rounded-full text-sm font-semibold transition-all',
                mode === tab.key ? 'bg-card text-ink shadow-sm' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <tab.icon className="size-4" aria-hidden="true" />
              {tab.label}
            </button>
          ))}
        </div>

        <h1 className="mt-6 text-2xl font-semibold text-ink">
          {mode === 'login' ? 'Xush kelibsiz!' : 'HalolQadamga qo‘shiling'}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          {mode === 'login'
            ? 'Email yoki telefon raqamingiz bilan kiring.'
            : 'Bir daqiqada hisob yarating — texnik bilim kerak emas.'}
        </p>

        <form onSubmit={submit} className="mt-6 flex flex-col gap-4" noValidate>
          {mode === 'register' && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="fullName">Ism va familiya</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Masalan: Malika Karimova"
                autoComplete="name"
                className="h-11 rounded-xl"
                required
              />
            </div>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="identifier">Email yoki telefon</Label>
            <Input
              id="identifier"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="ota-ona@halolqadam.uz yoki +998 90 123 45 67"
              autoComplete="username"
              className="h-11 rounded-xl"
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="password">Parol</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Kamida 6 belgi"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              className="h-11 rounded-xl"
              required
            />
          </div>

          {mode === 'register' && (
            <>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-sm font-semibold text-foreground">Kim sifatida qo‘shilasiz?</legend>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { key: 'PARENT', label: 'Ota-ona', icon: HeartHandshake },
                      { key: 'TEACHER', label: 'Tarbiyachi', icon: GraduationCap },
                    ] as const
                  ).map((option) => (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => setRole(option.key)}
                      aria-pressed={role === option.key}
                      data-voice={option.key === 'PARENT' ? 'ota ona | ota-ona sifatida' : 'tarbiyachi | tarbiyachi sifatida'}
                      className={cn(
                        'flex items-center gap-2 rounded-2xl border-2 px-3 py-3 text-left text-sm font-semibold transition-all',
                        role === option.key
                          ? 'border-primary bg-lilac text-primary'
                          : 'border-border bg-card text-muted-foreground hover:border-primary/40',
                      )}
                    >
                      <option.icon className="size-5 shrink-0" aria-hidden="true" />
                      {option.label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="flex flex-col gap-2">
                <Label htmlFor="inviteCode">
                  Bog‘cha kodi <span className="font-normal text-muted-foreground">(ixtiyoriy)</span>
                </Label>
                <Input
                  id="inviteCode"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="Masalan: QUYOSH24"
                  className="h-11 rounded-xl uppercase"
                />
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Kodni tarbiyachidan oling. Kod guruhga biriktiradi; keyin ham qo‘shish mumkin.
                </p>
              </div>

              {role === 'PARENT' && (
                <div className="grid grid-cols-[1fr_110px] gap-3">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="childName">Farzand ismi</Label>
                    <Input
                      id="childName"
                      value={childName}
                      onChange={(e) => setChildName(e.target.value)}
                      placeholder="Aziz"
                      className="h-11 rounded-xl"
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="childAge">Yoshi</Label>
                    <Input
                      id="childAge"
                      type="number"
                      min={3}
                      max={7}
                      value={childAge}
                      onChange={(e) => setChildAge(e.target.value)}
                      className="h-11 rounded-xl"
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-semibold text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {error}
            </div>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="mt-1 h-12 rounded-full text-base font-semibold"
            data-voice={mode === 'login' ? 'kirish | tizimga kirish' : 'royxatdan otish | hisob yaratish'}
          >
            {loading ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : null}
            {mode === 'login' ? 'Kirish' : 'Hisob yaratish'}
            {!loading && <ArrowRight className="size-4" aria-hidden="true" />}
          </Button>
        </form>
      </div>

      <div className="mt-4 rounded-[1.5rem] border border-dashed border-border bg-card/70 p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Sinov hisoblari · parol: halol123</p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {TEST_ACCOUNTS.map((account) => (
            <button
              key={account.identifier}
              type="button"
              onClick={() => fillTest(account)}
              data-voice={`sinov hisobi ${account.label}`}
              className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
            >
              {account.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
