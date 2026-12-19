'use client'

import { useCallback, useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  BarChart3,
  Check,
  Clock,
  ExternalLink,
  GraduationCap,
  HeartHandshake,
  Loader2,
  MonitorPlay,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Users,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const TOTAL_SECONDS = 300

const STEPS = [
  {
    key: 'child',
    title: 'Bola o‘ynaydi',
    short: 'Bola',
    icon: MonitorPlay,
    url: '/play?demo=1',
    tone: 'bg-lilac text-primary',
    script:
      'Bu bola rejimi: katta tugmalar, ortiqcha matn yo‘q. Video belgilangan daqiqada to‘xtaydi va bola A yoki B ni tanlaydi. Tanlovga qarab hikoya davom etadi va yulduzcha beriladi.',
    action: 'Iframe ichida epizodni tanlab, tanlovni bosing — natija darhol saqlanadi.',
  },
  {
    key: 'parent',
    title: 'Ota-ona natijani ko‘radi',
    short: 'Ota-ona',
    icon: HeartHandshake,
    url: '/parent?demo=1',
    tone: 'bg-sun/40 text-sun-foreground',
    script:
      'Ota-ona panelida farzandning yulduzchalari, adolatli tanlov foizi, “Bugungi suhbat” savollari va o‘sish grafigi ko‘rinadi. Hozirgina o‘ynalgan urinish ham shu yerda aks etadi.',
    action: '“Bugungi suhbat” kartochkasiga va grafiklarga e’tibor qarating.',
  },
  {
    key: 'teacher',
    title: 'Tarbiyachi havolani ulashadi',
    short: 'Tarbiyachi',
    icon: GraduationCap,
    url: '/teacher?demo=1',
    tone: 'bg-mint/40 text-mint-foreground',
    script:
      'Tarbiyachi guruh yulduzchalarini ko‘radi, tayyor 20 daqiqalik dars ssenariysini oladi va Telegram uchun muddati cheklangan havola yaratadi.',
    action: '“Havola yaratish” tugmasini bosing — havola va Telegram tugmasi chiqadi.',
  },
  {
    key: 'report',
    title: 'Ochiq hisobot yangilanadi',
    short: 'Hisobot',
    icon: BarChart3,
    url: '/ochiq-hisobot',
    tone: 'bg-sky/40 text-sky-foreground',
    script:
      'Ochiq hisobot hamma uchun ochiq: umumiy statistika, mavzular kesimi va oylik dinamika. Bola o‘ynagan har bir urinish shu ko‘rsatkichlarga qo‘shiladi.',
    action: 'Mavzular kesimidagi foizlar va oylik o‘sishni ko‘rsating.',
  },
] as const

type Summary = {
  groupName: string
  kindergartenName: string
  children: number
  attempts: number
  fairPercent: number
  shareToken: string
}

function formatTime(total: number) {
  const s = Math.max(0, Math.floor(total))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export function DemoClient({
  initialSummary,
  initialShareToken,
}: {
  initialSummary: Summary | null
  initialShareToken: string | null
}) {
  const [phase, setPhase] = useState<'idle' | 'running' | 'finished'>('idle')
  const [summary, setSummary] = useState<Summary | null>(initialSummary)
  const [shareToken, setShareToken] = useState<string | null>(initialShareToken)
  const [stepIndex, setStepIndex] = useState(0)
  const [secondsLeft, setSecondsLeft] = useState(TOTAL_SECONDS)
  const [seeding, setSeeding] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const step = STEPS[stepIndex]

  useEffect(() => {
    if (phase !== 'running') return
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          setPhase('finished')
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [phase])

  const startTour = useCallback(async (reseed: boolean) => {
    setError(null)
    if (reseed || !summary) {
      setSeeding(true)
      try {
        const res = await fetch('/api/demo/seed', { method: 'POST' })
        const data = await res.json()
        if (!res.ok) {
          setError(data.error ?? 'Demo ma’lumotlarni tayyorlab bo‘lmadi.')
          return
        }
        setSummary(data.summary)
        setShareToken(data.summary.shareToken)
      } catch {
        setError('Server bilan aloqa uzildi. Qayta urinib ko‘ring.')
        return
      } finally {
        setSeeding(false)
      }
    }
    setStepIndex(0)
    setSecondsLeft(TOTAL_SECONDS)
    setPhase('running')
  }, [summary])

  const elapsed = TOTAL_SECONDS - secondsLeft
  const timeProgress = Math.round((elapsed / TOTAL_SECONDS) * 100)

  return (
    <div className="min-h-screen bg-background">
      <AnimatePresence mode="wait">
        {phase === 'idle' && (
          <motion.main
            key="idle"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35 }}
            className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14"
          >
            <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-card px-4 py-2 text-sm font-semibold text-primary shadow-sm">
                  <Sparkles className="size-4" aria-hidden="true" />
                  Taqdimot rejimi · komissiya uchun
                </span>
                <h1 className="mt-6 text-balance text-4xl font-semibold leading-[1.08] text-ink sm:text-5xl">
                  5 daqiqada HalolQadamni ko‘rsating
                </h1>
                <p className="mt-5 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
                  Bitta tugma demo ma’lumotlarni to‘ldiradi va tayyor tur boshlanadi: bola o‘ynaydi, ota-ona natijani
                  ko‘radi, tarbiyachi havolani ulashadi, ochiq hisobot yangilanadi.
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <Button
                    onClick={() => startTour(true)}
                    disabled={seeding}
                    className="h-auto min-h-14 w-full whitespace-normal rounded-[1.75rem] px-6 py-3.5 text-center text-base font-semibold leading-snug shadow-[0_10px_30px_-10px_var(--color-primary)] sm:w-auto sm:rounded-full sm:px-7"
                  >
                    {seeding ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Play className="size-5 fill-current" aria-hidden="true" />}
                    {seeding ? 'Demo ma’lumotlar tayyorlanmoqda...' : 'Demo ma’lumotlarni to‘ldirish va turni boshlash'}
                  </Button>
                  {summary && (
                    <Button
                      variant="outline"
                      onClick={() => startTour(false)}
                      disabled={seeding}
                      className="h-auto min-h-14 w-full whitespace-normal rounded-[1.75rem] border-2 px-6 py-3.5 text-center text-base font-semibold leading-snug sm:w-auto sm:rounded-full"
                    >
                      <RotateCcw className="size-5 text-primary" aria-hidden="true" />
                      Mavjud ma’lumot bilan boshlash
                    </Button>
                  )}
                </div>

                {error && (
                  <p role="alert" className="mt-4 rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-semibold text-destructive">
                    {error}
                  </p>
                )}

                {summary && (
                  <div className="mt-6 flex flex-wrap gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-mint/30 px-3 py-1.5 text-sm font-bold text-mint-foreground">
                      <Check className="size-4" aria-hidden="true" />
                      Demo tayyor: {summary.groupName}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-lilac px-3 py-1.5 text-sm font-bold text-primary">
                      <Users className="size-4" aria-hidden="true" />
                      {summary.children} bola
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-sun/40 px-3 py-1.5 text-sm font-bold text-sun-foreground">
                      <Star className="size-4" aria-hidden="true" />
                      {summary.attempts} urinish · {summary.fairPercent}% adolatli
                    </span>
                  </div>
                )}
              </div>

              <div className="relative mx-auto w-full max-w-[520px]">
                <div className="blob-2 absolute inset-4 -z-10 bg-gradient-to-br from-lilac via-card to-sun/40" />
                <Image
                  src="/images/demo-stage.png"
                  alt="Tarbiyachi planshetda platformani komissiyaga taqdim etmoqda"
                  width={1024}
                  height={768}
                  priority
                  className="relative w-full rounded-[2.5rem] mix-blend-multiply"
                />
              </div>
            </div>

            <section className="mt-14" aria-label="Taqdimot qadamlari">
              <h2 className="text-2xl font-semibold text-ink">Tur 4 qadamdan iborat</h2>
              <p className="mt-1.5 text-muted-foreground">Har bir qadam uchun taymer va tayyor matn beriladi.</p>
              <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {STEPS.map((item, index) => (
                  <li key={item.key} className="rounded-[1.75rem] border border-border bg-card p-5">
                    <div className="flex items-center justify-between">
                      <span className={cn('flex size-11 items-center justify-center rounded-2xl', item.tone)}>
                        <item.icon className="size-5" aria-hidden="true" />
                      </span>
                      <span className="font-display text-3xl font-semibold text-border" aria-hidden="true">
                        {index + 1}
                      </span>
                    </div>
                    <h3 className="mt-4 text-lg font-semibold text-ink">{item.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.action}</p>
                  </li>
                ))}
              </ol>
            </section>

            <div className="mt-10 flex flex-wrap items-center gap-4 text-sm font-semibold text-muted-foreground">
              <Link href="/" className="hover:text-primary">
                ← Bosh sahifaga qaytish
              </Link>
              <Link href="/ochiq-hisobot" className="hover:text-primary">
                Ochiq hisobot
              </Link>
              <Link href="/auth" className="hover:text-primary">
                Kirish
              </Link>
            </div>
          </motion.main>
        )}

        {phase === 'running' && (
          <motion.main
            key="running"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="mx-auto max-w-7xl px-4 py-5 sm:px-6"
          >
            <div className="sticky top-3 z-30 rounded-[1.75rem] border border-border bg-card/95 p-4 shadow-lg backdrop-blur-xl">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      'flex h-12 items-center gap-2 rounded-2xl px-4 font-display text-2xl font-semibold tabular-nums',
                      secondsLeft <= 30 ? 'bg-coral/20 text-coral-foreground' : 'bg-lilac text-primary',
                    )}
                    aria-live="off"
                  >
                    <Clock className="size-5" aria-hidden="true" />
                    {formatTime(secondsLeft)}
                  </span>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                      {stepIndex + 1}-qadam / {STEPS.length}
                    </p>
                    <p className="text-base font-bold text-ink">{step.title}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="hidden items-center gap-2 sm:flex">
                  {STEPS.map((item, index) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setStepIndex(index)}
                      aria-label={`${index + 1}-qadam: ${item.title}`}
                      aria-current={index === stepIndex ? 'step' : undefined}
                      className={cn(
                        'flex size-9 items-center justify-center rounded-full text-sm font-bold transition-all',
                        index === stepIndex
                          ? 'bg-primary text-primary-foreground'
                          : index < stepIndex
                            ? 'bg-mint/40 text-mint-foreground'
                            : 'bg-muted text-muted-foreground',
                      )}
                    >
                      {index < stepIndex ? <Check className="size-4" aria-hidden="true" /> : index + 1}
                    </button>
                  ))}
                  </div>
                  <Button variant="ghost" className="h-10 rounded-full px-4 font-semibold" onClick={() => setPhase('finished')}>
                    Tugatish
                  </Button>
                </div>
              </div>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary transition-all duration-1000" style={{ width: `${timeProgress}%` }} />
              </div>
            </div>

            <div className="mt-5 grid gap-5 lg:grid-cols-[340px_1fr]">
              <aside className="flex flex-col gap-4">
                <div className="rounded-[1.75rem] border border-border bg-card p-5">
                  <span className={cn('flex size-12 items-center justify-center rounded-2xl', step.tone)}>
                    <step.icon className="size-6" aria-hidden="true" />
                  </span>
                  <h2 className="mt-4 text-2xl font-semibold text-ink">{step.title}</h2>
                  <p className="mt-3 text-[15px] leading-relaxed text-foreground/80">{step.script}</p>
                  <div className="mt-4 rounded-2xl bg-sun/25 px-4 py-3 text-sm font-semibold text-sun-foreground">
                    {step.action}
                  </div>
                  <div className="mt-5 flex flex-col gap-2">
                    <Button
                      className="h-12 w-full rounded-full text-base font-semibold"
                      onClick={() => {
                        if (stepIndex + 1 >= STEPS.length) setPhase('finished')
                        else setStepIndex(stepIndex + 1)
                      }}
                    >
                      {stepIndex + 1 >= STEPS.length ? 'Taqdimotni yakunlash' : 'Keyingi qadam'}
                      <ArrowRight className="size-5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="outline"
                      className="h-11 w-full rounded-full border-2 font-semibold"
                      render={<a href={step.url} target="_blank" rel="noreferrer" />}
                    >
                      <ExternalLink className="size-4" aria-hidden="true" />
                      Yangi oynada ochish
                    </Button>
                  </div>
                </div>

                {summary && (
                  <div className="rounded-[1.75rem] bg-lilac p-5">
                    <p className="text-xs font-bold uppercase tracking-wide text-primary">Demo guruh</p>
                    <p className="mt-1 text-base font-bold text-ink">{summary.groupName}</p>
                    <p className="text-sm font-semibold text-foreground/70">{summary.kindergartenName}</p>
                    <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl bg-card px-2 py-2">
                        <p className="font-display text-xl font-semibold text-ink">{summary.children}</p>
                        <p className="text-[11px] font-bold text-muted-foreground">bola</p>
                      </div>
                      <div className="rounded-xl bg-card px-2 py-2">
                        <p className="font-display text-xl font-semibold text-ink">{summary.attempts}</p>
                        <p className="text-[11px] font-bold text-muted-foreground">urinish</p>
                      </div>
                      <div className="rounded-xl bg-card px-2 py-2">
                        <p className="font-display text-xl font-semibold text-ink">{summary.fairPercent}%</p>
                        <p className="text-[11px] font-bold text-muted-foreground">adolatli</p>
                      </div>
                    </div>
                    {shareToken && (
                      <p className="mt-3 break-all rounded-xl bg-card px-3 py-2 text-xs font-semibold text-muted-foreground">
                        Ulashish havolasi: /share/{shareToken}
                      </p>
                    )}
                  </div>
                )}
              </aside>

              <div className="overflow-hidden rounded-[1.75rem] border border-border bg-card shadow-lg">
                <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="size-2.5 rounded-full bg-coral/70" />
                    <span className="size-2.5 rounded-full bg-sun" />
                    <span className="size-2.5 rounded-full bg-mint" />
                  </div>
                  <p className="truncate rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
                    halolqadam.uz{step.url}
                  </p>
                </div>
                <iframe
                  key={step.url}
                  src={step.url}
                  title={step.title}
                  className="h-[68vh] min-h-[520px] w-full bg-background"
                />
              </div>
            </div>
          </motion.main>
        )}

        {phase === 'finished' && (
          <motion.main
            key="finished"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-4 py-12 text-center"
          >
            <span className="flex size-20 items-center justify-center rounded-full bg-mint/40 text-mint-foreground">
              <Check className="size-10" aria-hidden="true" />
            </span>
            <h1 className="mt-6 text-balance text-4xl font-semibold text-ink">Taqdimot yakunlandi!</h1>
            <p className="mt-4 max-w-lg text-pretty text-lg leading-relaxed text-muted-foreground">
              Komissiya to‘rt qadamni ko‘rdi: bola o‘ynadi, ota-ona natijani ko‘rdi, tarbiyachi havolani ulashdi va ochiq
              hisobot yangilandi.
            </p>

            {summary && (
              <div className="mt-8 grid w-full grid-cols-3 gap-3">
                <div className="rounded-2xl border border-border bg-card p-4">
                  <p className="font-display text-3xl font-semibold text-ink">{summary.children}</p>
                  <p className="mt-1 text-sm font-semibold text-muted-foreground">demo bola</p>
                </div>
                <div className="rounded-2xl border border-border bg-card p-4">
                  <p className="font-display text-3xl font-semibold text-ink">{summary.attempts}</p>
                  <p className="mt-1 text-sm font-semibold text-muted-foreground">urinish</p>
                </div>
                <div className="rounded-2xl border border-border bg-card p-4">
                  <p className="font-display text-3xl font-semibold text-ink">{summary.fairPercent}%</p>
                  <p className="mt-1 text-sm font-semibold text-muted-foreground">adolatli tanlov</p>
                </div>
              </div>
            )}

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button onClick={() => startTour(true)} disabled={seeding} className="h-13 rounded-full px-7 text-base font-semibold">
                {seeding ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <RotateCcw className="size-5" aria-hidden="true" />}
                Turni qaytadan boshlash
              </Button>
              <Button variant="outline" className="h-13 rounded-full border-2 px-6 text-base font-semibold" render={<Link href="/" />}>
                Bosh sahifa
              </Button>
              <Button variant="ghost" className="h-13 rounded-full px-6 text-base font-semibold" render={<Link href="/ochiq-hisobot" />}>
                Ochiq hisobot
              </Button>
            </div>
          </motion.main>
        )}
      </AnimatePresence>
    </div>
  )
}
