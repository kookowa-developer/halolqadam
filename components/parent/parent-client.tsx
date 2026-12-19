'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  AlertCircle,
  Check,
  Clock,
  Gamepad2,
  Loader2,
  MessageCircleHeart,
  Plus,
  Scale,
  Sparkles,
  Star,
  Target,
  TrendingUp,
} from 'lucide-react'
import { KidAvatar } from '@/components/kid-avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatDateTime as formatDate } from '@/lib/format'
import { AVATARS, TOPIC_LABELS, type AttemptWithEpisode, type ChildProfile, type Episode, type GameScore } from '@/lib/types'
import { cn } from '@/lib/utils'

const GAME_LABELS: Record<string, string> = {
  'fair-sort': 'Adolatli yoki noadolat?',
  'queue-order': 'Navbatni to‘g‘ri tartibla',
}

export function ParentClient({
  parentName,
  children,
  attemptsByChild,
  scoresByChild,
  episodes,
  demo,
}: {
  parentName: string
  children: ChildProfile[]
  attemptsByChild: Record<string, AttemptWithEpisode[]>
  scoresByChild: Record<string, GameScore[]>
  episodes: Episode[]
  demo: boolean
}) {
  const router = useRouter()
  const [selectedId, setSelectedId] = useState(children[0]?.id ?? '')
  const [showAdd, setShowAdd] = useState(false)
  const [savingLimit, setSavingLimit] = useState(false)
  const [limitValue, setLimitValue] = useState(children[0]?.screen_limit_min ?? 20)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ nickname: '', age: '5', avatar_id: 'star', screen_limit_min: '20', invite_code: '' })

  const selected = children.find((c) => c.id === selectedId) ?? children[0]
  const attempts = selected ? (attemptsByChild[selected.id] ?? []) : []
  const scores = selected ? (scoresByChild[selected.id] ?? []) : []

  const stats = useMemo(() => {
    const total = attempts.length
    const fair = attempts.filter((a) => a.is_fair === 1).length
    return {
      total,
      fair,
      fairPercent: total > 0 ? Math.round((fair / total) * 100) : 0,
      stars: selected?.stars_count ?? 0,
    }
  }, [attempts, selected])

  const topicData = useMemo(() => {
    const map = new Map<string, { label: string; attempts: number; fair: number }>()
    for (const attempt of attempts) {
      const key = attempt.episode_topic
      const entry = map.get(key) ?? { label: TOPIC_LABELS[key] ?? key, attempts: 0, fair: 0 }
      entry.attempts += 1
      entry.fair += attempt.is_fair
      map.set(key, entry)
    }
    return Array.from(map.values()).map((entry) => ({
      label: entry.label,
      attempts: entry.attempts,
      fairPercent: Math.round((entry.fair / entry.attempts) * 100),
    }))
  }, [attempts])

  const trendData = useMemo(() => {
    const chronological = [...attempts].reverse().slice(-12)
    let fairCount = 0
    return chronological.map((attempt, index) => {
      fairCount += attempt.is_fair
      return {
        name: `${index + 1}`,
        fairPercent: Math.round((fairCount / (index + 1)) * 100),
      }
    })
  }, [attempts])

  const conversation = useMemo(() => {
    const latest = attempts[0]
    const episode = latest ? episodes.find((e) => e.id === latest.episode_id) : episodes[0]
    if (!episode) return null
    let questions: string[] = []
    try {
      questions = JSON.parse(episode.parent_questions_json) as string[]
    } catch {
      questions = []
    }
    return { title: episode.title, questions: questions.filter(Boolean), homeTask: episode.home_task_text }
  }, [attempts, episodes])

  function selectChild(child: ChildProfile) {
    setSelectedId(child.id)
    setLimitValue(child.screen_limit_min)
    setNotice(null)
    setError(null)
  }

  async function saveLimit() {
    if (!selected) return
    setSavingLimit(true)
    setError(null)
    setNotice(null)
    try {
      const res = await fetch('/api/children', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selected.id, screen_limit_min: Number(limitValue) }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Saqlanmadi.')
        return
      }
      setNotice('Kunlik limit saqlandi.')
      router.refresh()
    } catch {
      setError('Server bilan aloqa uzildi.')
    } finally {
      setSavingLimit(false)
    }
  }

  async function addChild(event: React.FormEvent) {
    event.preventDefault()
    setAdding(true)
    setError(null)
    try {
      const res = await fetch('/api/children', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nickname: form.nickname,
          age: Number(form.age),
          avatar_id: form.avatar_id,
          screen_limit_min: Number(form.screen_limit_min),
          invite_code: form.invite_code,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Farzand qo‘shilmadi.')
        return
      }
      setShowAdd(false)
      setForm({ nickname: '', age: '5', avatar_id: 'star', screen_limit_min: '20', invite_code: '' })
      setNotice('Farzand profili qo‘shildi.')
      router.refresh()
    } catch {
      setError('Server bilan aloqa uzildi.')
    } finally {
      setAdding(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-bold uppercase tracking-wide text-primary">Ota-ona paneli</p>
          <h1 className="mt-1 text-3xl font-semibold text-ink">Salom, {parentName.split(' ')[0]}!</h1>
          <p className="mt-1.5 text-muted-foreground">Farzandingizning bugungi qadamlari va uy suhbati shu yerda.</p>
        </div>
        <Button className="h-11 w-fit rounded-full px-5 font-semibold" render={<Link href="/play" />}>
          <Sparkles className="size-4" aria-hidden="true" />
          Bola rejimida ochish
        </Button>
      </div>

      {demo && (
        <div className="flex items-start gap-2 rounded-2xl bg-sun/30 px-4 py-3 text-sm font-semibold text-sun-foreground">
          <Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Demo ko‘rinish: bu yerda taqdimot uchun tayyorlangan namunaviy guruh ma’lumotlari ko‘rsatilgan.
        </div>
      )}

      <section aria-label="Farzandlar">
        <div className="flex flex-wrap items-center gap-3">
          {children.map((child) => (
            <button
              key={child.id}
              type="button"
              onClick={() => selectChild(child)}
              aria-pressed={child.id === selected?.id}
              className={cn(
                'flex items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition-all',
                child.id === selected?.id
                  ? 'border-primary bg-lilac shadow-sm'
                  : 'border-border bg-card hover:border-primary/40',
              )}
            >
              <KidAvatar avatarId={child.avatar_id} />
              <span>
                <span className="block text-base font-bold text-ink">{child.nickname}</span>
                <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                  <Star className="size-3.5 fill-sun text-sun" aria-hidden="true" />
                  {child.stars_count} yulduzcha · {child.age} yosh
                </span>
              </span>
            </button>
          ))}
          {!demo && (
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="flex items-center gap-2 rounded-2xl border-2 border-dashed border-border px-4 py-3 text-sm font-bold text-muted-foreground transition-colors hover:border-primary hover:text-primary"
            >
              <Plus className="size-4" aria-hidden="true" />
              Farzand qo‘shish
            </button>
          )}
        </div>

        {showAdd && (
          <form onSubmit={addChild} className="mt-4 rounded-[2rem] border border-border bg-card p-6">
            <h2 className="text-lg font-semibold text-ink">Yangi farzand profili</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="nickname">Ism (taxallus)</Label>
                <Input
                  id="nickname"
                  value={form.nickname}
                  onChange={(e) => setForm({ ...form, nickname: e.target.value })}
                  placeholder="Masalan: Aziz"
                  className="h-11 rounded-xl"
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="age">Yoshi</Label>
                <Input
                  id="age"
                  type="number"
                  min={3}
                  max={7}
                  value={form.age}
                  onChange={(e) => setForm({ ...form, age: e.target.value })}
                  className="h-11 rounded-xl"
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="limit">Kunlik ekran vaqti (daqiqa)</Label>
                <Input
                  id="limit"
                  type="number"
                  min={5}
                  max={120}
                  value={form.screen_limit_min}
                  onChange={(e) => setForm({ ...form, screen_limit_min: e.target.value })}
                  className="h-11 rounded-xl"
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="invite">Bog‘cha kodi (ixtiyoriy)</Label>
                <Input
                  id="invite"
                  value={form.invite_code}
                  onChange={(e) => setForm({ ...form, invite_code: e.target.value.toUpperCase() })}
                  placeholder="QUYOSH24"
                  className="h-11 rounded-xl uppercase"
                />
              </div>
            </div>
            <fieldset className="mt-4">
              <legend className="mb-2 text-sm font-semibold text-foreground">Avatar tanlang</legend>
              <div className="flex flex-wrap gap-2">
                {AVATARS.map((avatar) => (
                  <button
                    key={avatar}
                    type="button"
                    onClick={() => setForm({ ...form, avatar_id: avatar })}
                    aria-pressed={form.avatar_id === avatar}
                    aria-label={`Avatar: ${avatar}`}
                    className={cn(
                      'rounded-full p-1 transition-all',
                      form.avatar_id === avatar ? 'ring-3 ring-primary' : 'opacity-70 hover:opacity-100',
                    )}
                  >
                    <KidAvatar avatarId={avatar} />
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="mt-5 flex gap-2">
              <Button type="submit" disabled={adding} className="h-11 rounded-full px-6 font-semibold">
                {adding && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                Qo‘shish
              </Button>
              <Button type="button" variant="ghost" className="h-11 rounded-full px-5 font-semibold" onClick={() => setShowAdd(false)}>
                Bekor qilish
              </Button>
            </div>
          </form>
        )}
      </section>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-semibold text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="flex items-start gap-2 rounded-2xl bg-mint/30 px-4 py-3 text-sm font-semibold text-mint-foreground">
          <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {notice}
        </div>
      )}

      {selected && (
        <>
          <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Asosiy ko‘rsatkichlar">
            {[
              { label: 'Yulduzchalar', value: stats.stars, icon: Star, tone: 'bg-sun/40 text-sun-foreground' },
              { label: 'Urinishlar', value: stats.total, icon: Target, tone: 'bg-lilac text-primary' },
              { label: 'Adolatli tanlov', value: `${stats.fairPercent}%`, icon: Scale, tone: 'bg-mint/40 text-mint-foreground' },
              { label: 'Kunlik limit', value: `${selected.screen_limit_min} daq`, icon: Clock, tone: 'bg-sky/40 text-sky-foreground' },
            ].map((item) => (
              <div key={item.label} className="rounded-[1.75rem] border border-border bg-card p-5">
                <span className={`flex size-10 items-center justify-center rounded-2xl ${item.tone}`}>
                  <item.icon className="size-5" aria-hidden="true" />
                </span>
                <p className="mt-4 font-display text-3xl font-semibold leading-none text-ink">{item.value}</p>
                <p className="mt-1.5 text-sm font-semibold text-muted-foreground">{item.label}</p>
              </div>
            ))}
          </section>

          <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
            <div className="flex flex-col gap-6">
              <section className="rounded-[2rem] bg-card p-6 shadow-[0_24px_60px_-48px_var(--color-ink)] sm:p-7">
                <div className="flex items-center gap-3">
                  <span className="flex size-11 items-center justify-center rounded-2xl bg-sun/40 text-sun-foreground">
                    <MessageCircleHeart className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="text-xl font-semibold text-ink">Bugungi suhbat</h2>
                    <p className="text-sm font-semibold text-muted-foreground">
                      {conversation ? `“${conversation.title}” epizodi asosida` : 'Epizod tanlanganda savollar paydo bo‘ladi'}
                    </p>
                  </div>
                </div>

                {conversation ? (
                  <>
                    <ol className="mt-5 flex flex-col gap-3">
                      {conversation.questions.map((question, index) => (
                        <li key={question} className="flex items-start gap-3 rounded-2xl bg-muted/70 px-4 py-3">
                          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary font-display text-sm font-semibold text-primary-foreground">
                            {index + 1}
                          </span>
                          <span className="text-[15px] font-semibold leading-relaxed text-foreground/90">{question}</span>
                        </li>
                      ))}
                    </ol>
                    {conversation.homeTask && (
                      <div className="mt-4 rounded-2xl border-2 border-dashed border-sun bg-sun/20 px-4 py-3.5">
                        <p className="text-xs font-bold uppercase tracking-wide text-sun-foreground">Uy vazifasi</p>
                        <p className="mt-1 text-[15px] font-semibold leading-relaxed text-foreground/90">{conversation.homeTask}</p>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="mt-4 text-sm text-muted-foreground">Hozircha epizodlar mavjud emas.</p>
                )}
              </section>

              <section className="grid gap-6 md:grid-cols-2">
                <div className="rounded-[2rem] border border-border bg-card p-6">
                  <h2 className="text-lg font-semibold text-ink">Mavzular bo‘yicha adolatli tanlov</h2>
                  <p className="mt-1 text-sm font-semibold text-muted-foreground">Foizda, barcha urinishlar</p>
                  {topicData.length > 0 ? (
                    <div className="mt-4 h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={topicData} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                          <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                          <Tooltip
                            cursor={{ fill: 'var(--muted)' }}
                            contentStyle={{ borderRadius: 16, border: '1px solid var(--border)', fontSize: 12 }}
                            formatter={(value) => [`${value}%`, 'Adolatli tanlov']}
                          />
                          <Bar dataKey="fairPercent" fill="var(--chart-1)" radius={[10, 10, 0, 0]} maxBarSize={44} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="mt-6 rounded-2xl bg-muted/70 px-4 py-6 text-center text-sm font-semibold text-muted-foreground">
                      Hali urinishlar yo‘q. Birinchi epizodni birga ko‘ring.
                    </p>
                  )}
                </div>

                <div className="rounded-[2rem] border border-border bg-card p-6">
                  <h2 className="text-lg font-semibold text-ink">Adolatli tanlov o‘sishi</h2>
                  <p className="mt-1 text-sm font-semibold text-muted-foreground">Oxirgi urinishlar bo‘yicha</p>
                  {trendData.length > 0 ? (
                    <div className="mt-4 h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={trendData} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
                          <defs>
                            <linearGradient id="hqTrend" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="var(--chart-3)" stopOpacity={0.55} />
                              <stop offset="100%" stopColor="var(--chart-3)" stopOpacity={0.05} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                          <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                          <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                          <Tooltip
                            contentStyle={{ borderRadius: 16, border: '1px solid var(--border)', fontSize: 12 }}
                            formatter={(value) => [`${value}%`, 'Adolatli tanlov']}
                            labelFormatter={(label) => `${label}-urinish`}
                          />
                          <Area
                            type="monotone"
                            dataKey="fairPercent"
                            stroke="var(--chart-3)"
                            strokeWidth={3}
                            fill="url(#hqTrend)"
                            dot={{ r: 3, fill: 'var(--chart-3)' }}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="mt-6 rounded-2xl bg-muted/70 px-4 py-6 text-center text-sm font-semibold text-muted-foreground">
                      Grafik urinishlardan keyin shakllanadi.
                    </p>
                  )}
                </div>
              </section>

              <section className="rounded-[2rem] border border-border bg-card p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-ink">Oxirgi urinishlar</h2>
                  <span className="text-sm font-semibold text-muted-foreground">{attempts.length} ta</span>
                </div>
                {attempts.length > 0 ? (
                  <ul className="mt-4 flex flex-col divide-y divide-border">
                    {attempts.slice(0, 8).map((attempt) => (
                      <li key={attempt.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ink">{attempt.episode_title}</p>
                          <p className="text-xs font-semibold text-muted-foreground">
                            {formatDate(attempt.created_at)} · {TOPIC_LABELS[attempt.episode_topic]}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span
                            className={cn(
                              'rounded-full px-2.5 py-1 text-xs font-bold',
                              attempt.is_fair ? 'bg-mint/40 text-mint-foreground' : 'bg-coral/20 text-coral-foreground',
                            )}
                          >
                            {attempt.is_fair ? 'Adolatli' : 'Noadolat'}
                          </span>
                          <span className="flex items-center gap-1 text-sm font-bold text-sun-foreground">
                            <Star className="size-3.5 fill-sun text-sun" aria-hidden="true" />
                            +{attempt.stars_earned}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 rounded-2xl bg-muted/70 px-4 py-6 text-center text-sm font-semibold text-muted-foreground">
                    {selected.nickname} hali epizod o‘ynamagan. “Bola rejimida ochish” tugmasini bosing.
                  </p>
                )}
              </section>
            </div>

            <div className="flex flex-col gap-6">
              <section className="rounded-[2rem] border border-border bg-card p-6">
                <h2 className="text-lg font-semibold text-ink">Kunlik ekran vaqti</h2>
                <p className="mt-1 text-sm font-semibold text-muted-foreground">
                  {selected.nickname} uchun kunlik limit. Vaqt tugaganda yumshoq xayrlashuv ekrani chiqadi.
                </p>
                <div className="mt-5 flex items-center gap-3">
                  <Input
                    type="number"
                    min={5}
                    max={120}
                    value={limitValue}
                    onChange={(e) => setLimitValue(Number(e.target.value))}
                    className="h-11 w-24 rounded-xl text-center text-lg font-bold"
                    aria-label="Kunlik limit (daqiqa)"
                  />
                  <span className="text-sm font-semibold text-muted-foreground">daqiqa</span>
                  <Button
                    onClick={saveLimit}
                    disabled={savingLimit || limitValue === selected.screen_limit_min}
                    className="ml-auto h-11 rounded-full px-5 font-semibold"
                  >
                    {savingLimit && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                    Saqlash
                  </Button>
                </div>
                <input
                  type="range"
                  min={5}
                  max={60}
                  step={5}
                  value={Math.min(60, limitValue)}
                  onChange={(e) => setLimitValue(Number(e.target.value))}
                  className="mt-4 w-full accent-[var(--primary)]"
                  aria-label="Limitni surish"
                />
                <div className="mt-1 flex justify-between text-xs font-semibold text-muted-foreground">
                  <span>5 daq</span>
                  <span>60 daq</span>
                </div>
              </section>

              <section className="rounded-[2rem] border border-border bg-card p-6">
                <div className="flex items-center gap-2">
                  <Gamepad2 className="size-5 text-primary" aria-hidden="true" />
                  <h2 className="text-lg font-semibold text-ink">Mini o‘yinlar natijasi</h2>
                </div>
                {scores.length > 0 ? (
                  <ul className="mt-4 flex flex-col gap-2.5">
                    {scores.slice(0, 4).map((score) => (
                      <li key={score.id} className="flex items-center justify-between gap-3 rounded-2xl bg-muted/70 px-4 py-3">
                        <div>
                          <p className="text-sm font-bold text-ink">{GAME_LABELS[score.game_key] ?? score.game_key}</p>
                          <p className="text-xs font-semibold text-muted-foreground">{formatDate(score.created_at)}</p>
                        </div>
                        <span className="font-display text-lg font-semibold text-primary">
                          {score.score}/{score.max_score}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-sm font-semibold text-muted-foreground">Hali o‘yin o‘ynalmagan.</p>
                )}
              </section>

              <section className="rounded-[2rem] bg-lilac p-6">
                <div className="flex items-center gap-2">
                  <TrendingUp className="size-5 text-primary" aria-hidden="true" />
                  <h2 className="text-lg font-semibold text-ink">Ota-ona maslahati</h2>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-foreground/75">
                  Bolani tanlovi uchun jazolamang. “Nima uchun shunday qilding?” deb so‘rang va birga to‘g‘ri yo‘lni
                  toping — uzoq muddatli ta’sir shu suhbatlarda shakllanadi.
                </p>
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
