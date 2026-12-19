'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  AlertCircle,
  BookOpen,
  Check,
  Clock,
  Copy,
  Link2,
  Loader2,
  Scale,
  Send,
  Share2,
  Star,
  Users,
} from 'lucide-react'
import { KidAvatar } from '@/components/kid-avatar'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { formatDateTime as formatDate } from '@/lib/format'
import { TOPIC_LABELS, type ChildProfile, type Episode, type ShareLink } from '@/lib/types'
import { cn } from '@/lib/utils'

const LESSON_PLAN = [
  {
    time: '0–3 daqiqa',
    title: 'Suhbat bilan boshlash',
    text: '“Navbat nima? Navbatda turish nega muhim?” — bolalarning javoblarini tinglang.',
  },
  {
    time: '3–10 daqiqa',
    title: 'Epizodni birga ko‘rish',
    text: 'Katta ekranda epizodni qo‘ying. Pauza chiqqanda bolalar qo‘l ko‘tarib ovoz beradi.',
  },
  {
    time: '10–16 daqiqa',
    title: 'Tanlovni muhokama qilish',
    text: '“A tanlovni tanlagan bola nima his qildi? B tanlov-chi?” — rolli o‘yin qiling.',
  },
  {
    time: '16–20 daqiqa',
    title: 'Uyga vazifa va yulduzchalar',
    text: 'Har bir bolaga 1 ta maqtov ayting va ota-onalarga havolani yuboring.',
  },
]

export function TeacherClient({
  teacherName,
  group,
  children,
  childStats,
  episodes,
  shareLinks,
  demo,
}: {
  teacherName: string
  group: { id: string; name: string; kg_name: string; district: string; invite_code: string }
  children: ChildProfile[]
  childStats: Record<string, { attempts: number; fairPercent: number; lastAt: string | null }>
  episodes: Episode[]
  shareLinks: (ShareLink & { episode_title: string | null })[]
  demo: boolean
}) {
  const router = useRouter()
  const [episodeId, setEpisodeId] = useState(episodes[0]?.id ?? '')
  const [hours, setHours] = useState('24')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [created, setCreated] = useState<{ path: string; expiresAt: string } | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  const totalStars = children.reduce((sum, child) => sum + child.stars_count, 0)
  const totalAttempts = Object.values(childStats).reduce((sum, s) => sum + s.attempts, 0)
  const totalFair = Object.values(childStats).reduce((sum, s) => sum + Math.round((s.fairPercent / 100) * s.attempts), 0)
  const groupFairPercent = totalAttempts > 0 ? Math.round((totalFair / totalAttempts) * 100) : 0
  const milestone = totalStars >= 200 ? 200 : totalStars >= 100 ? 100 : 50
  const milestoneProgress = Math.min(100, Math.round((totalStars / milestone) * 100))

  const activeLinks = useMemo(
    () => shareLinks.filter((link) => new Date(link.expires_at).getTime() > Date.now()),
    [shareLinks],
  )

  function absoluteUrl(path: string) {
    if (typeof window === 'undefined') return path
    return `${window.location.origin}${path}`
  }

  async function copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(key)
      setTimeout(() => setCopied(null), 2000)
    } catch {
      setError('Nusxalash imkoni bo‘lmadi. Havolani qo‘lda belgilab nusxalang.')
    }
  }

  async function createLink(event: React.FormEvent) {
    event.preventDefault()
    setCreating(true)
    setError(null)
    setCreated(null)
    try {
      const res = await fetch('/api/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ episode_id: episodeId, hours: Number(hours), demo }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Havola yaratilmadi.')
        return
      }
      setCreated({ path: data.path, expiresAt: data.expiresAt })
      router.refresh()
    } catch {
      setError('Server bilan aloqa uzildi.')
    } finally {
      setCreating(false)
    }
  }

  const shareText = created
    ? `HalolQadam: ${group.name} guruhi uchun “${episodes.find((e) => e.id === episodeId)?.title ?? 'epizod'}” darsi. Bolangiz bilan birga ko‘ring!`
    : ''

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-bold uppercase tracking-wide text-primary">Tarbiyachi paneli</p>
          <h1 className="mt-1 text-3xl font-semibold text-ink">Salom, {teacherName.split(' ')[0]}!</h1>
          <p className="mt-1.5 text-muted-foreground">
            {group.name} · {group.kg_name} · {group.district}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-2xl border border-dashed border-border bg-card px-4 py-2.5">
          <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Bog‘cha kodi</span>
          <span className="font-display text-lg font-semibold tracking-wider text-primary">{group.invite_code}</span>
        </div>
      </div>

      {demo && (
        <div className="flex items-start gap-2 rounded-2xl bg-sun/30 px-4 py-3 text-sm font-semibold text-sun-foreground">
          <Share2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Demo ko‘rinish: taqdimot uchun tayyorlangan “Yulduzcha guruhi” ma’lumotlari ko‘rsatilgan.
        </div>
      )}

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Guruh ko‘rsatkichlari">
        <div className="rounded-[1.75rem] bg-primary p-5 text-primary-foreground">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-primary-foreground/15">
            <Star className="size-5 fill-current" aria-hidden="true" />
          </span>
          <p className="mt-4 font-display text-3xl font-semibold leading-none">{totalStars}</p>
          <p className="mt-1.5 text-sm font-semibold text-primary-foreground/80">“Adolatli guruh” yulduzchalari</p>
        </div>
        <div className="rounded-[1.75rem] border border-border bg-card p-5">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-lilac text-primary">
            <Users className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-4 font-display text-3xl font-semibold leading-none text-ink">{children.length}</p>
          <p className="mt-1.5 text-sm font-semibold text-muted-foreground">Guruh bolalari</p>
        </div>
        <div className="rounded-[1.75rem] border border-border bg-card p-5">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-mint/40 text-mint-foreground">
            <Scale className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-4 font-display text-3xl font-semibold leading-none text-ink">{groupFairPercent}%</p>
          <p className="mt-1.5 text-sm font-semibold text-muted-foreground">Adolatli tanlov ulushi</p>
        </div>
        <div className="rounded-[1.75rem] border border-border bg-card p-5">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-sun/40 text-sun-foreground">
            <Link2 className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-4 font-display text-3xl font-semibold leading-none text-ink">{activeLinks.length}</p>
          <p className="mt-1.5 text-sm font-semibold text-muted-foreground">Faol ulashish havolalari</p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="flex flex-col gap-6">
          <section className="rounded-[2rem] border border-border bg-card p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-ink">Guruh bolalari</h2>
                <p className="mt-1 text-sm font-semibold text-muted-foreground">Yulduzchalar va adolatli tanlov foizi</p>
              </div>
              <div className="hidden w-40 sm:block">
                <div className="flex justify-between text-xs font-bold text-muted-foreground">
                  <span>Maqsad: {milestone}</span>
                  <span>{milestoneProgress}%</span>
                </div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-sun transition-all" style={{ width: `${milestoneProgress}%` }} />
                </div>
              </div>
            </div>

            {children.length > 0 ? (
              <ul className="mt-5 flex flex-col divide-y divide-border">
                {children.map((child) => {
                  const stat = childStats[child.id] ?? { attempts: 0, fairPercent: 0, lastAt: null }
                  return (
                    <li key={child.id} className="flex items-center gap-3 py-3">
                      <KidAvatar avatarId={child.avatar_id} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-ink">
                          {child.nickname} <span className="font-semibold text-muted-foreground">· {child.age} yosh</span>
                        </p>
                        <p className="text-xs font-semibold text-muted-foreground">
                          {stat.attempts > 0
                            ? `${stat.attempts} urinish · adolatli ${stat.fairPercent}% · oxirgi: ${stat.lastAt ? formatDate(stat.lastAt) : '—'}`
                            : 'Hali o‘ynamagan'}
                        </p>
                      </div>
                      <span className="flex shrink-0 items-center gap-1 rounded-full bg-sun/40 px-2.5 py-1 text-sm font-bold text-sun-foreground">
                        <Star className="size-3.5 fill-sun-foreground" aria-hidden="true" />
                        {child.stars_count}
                      </span>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="mt-5 rounded-2xl bg-muted/70 px-4 py-6 text-center text-sm font-semibold text-muted-foreground">
                Guruhda hali bola yo‘q. Ota-onalarga bog‘cha kodini ulashing: <strong>{group.invite_code}</strong>
              </p>
            )}
          </section>

          <section className="rounded-[2rem] border border-border bg-card p-6">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-lilac text-primary">
                <BookOpen className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-xl font-semibold text-ink">Tayyor dars ssenariysi</h2>
                <p className="text-sm font-semibold text-muted-foreground">20 daqiqalik mashg‘ulot · katta ekran uchun</p>
              </div>
            </div>
            <ol className="mt-5 grid gap-3 sm:grid-cols-2">
              {LESSON_PLAN.map((step, index) => (
                <li key={step.title} className="rounded-2xl bg-muted/70 p-4">
                  <div className="flex items-center gap-2">
                    <span className="flex size-7 items-center justify-center rounded-full bg-primary font-display text-sm font-semibold text-primary-foreground">
                      {index + 1}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-primary">
                      <Clock className="size-3.5" aria-hidden="true" />
                      {step.time}
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-base font-semibold text-ink">{step.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="flex flex-col gap-6">
          <section className="rounded-[2rem] bg-lilac p-6">
            <div className="flex items-center gap-2">
              <Send className="size-5 text-primary" aria-hidden="true" />
              <h2 className="text-xl font-semibold text-ink">Havolani ulashish</h2>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-foreground/70">
              Ota-onalar uchun muddati cheklangan havola yarating va Telegram orqali yuboring.
            </p>

            <form onSubmit={createLink} className="mt-5 flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="share-episode">Epizod</Label>
                <select
                  id="share-episode"
                  value={episodeId}
                  onChange={(e) => setEpisodeId(e.target.value)}
                  className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm font-semibold text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {episodes.map((episode) => (
                    <option key={episode.id} value={episode.id}>
                      {episode.title} · {TOPIC_LABELS[episode.topic]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="share-hours">Amal qilish muddati</Label>
                <select
                  id="share-hours"
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm font-semibold text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <option value="24">24 soat</option>
                  <option value="72">3 kun</option>
                  <option value="168">7 kun</option>
                </select>
              </div>
              <Button type="submit" disabled={creating || !episodeId} className="h-12 rounded-full text-base font-semibold">
                {creating ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Link2 className="size-5" aria-hidden="true" />}
                Havola yaratish
              </Button>
            </form>

            {error && (
              <div role="alert" className="mt-4 flex items-start gap-2 rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-semibold text-destructive">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {error}
              </div>
            )}

            {created && (
              <div className="mt-4 rounded-2xl bg-card p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-mint-foreground">Havola tayyor</p>
                <p className="mt-1.5 break-all rounded-xl bg-muted px-3 py-2 text-sm font-semibold text-ink">
                  {absoluteUrl(created.path)}
                </p>
                <p className="mt-2 text-xs font-semibold text-muted-foreground">
                  Amal qiladi: {formatDate(created.expiresAt)} gacha
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    className="h-10 rounded-full px-4 font-semibold"
                    onClick={() => copy(absoluteUrl(created.path), 'new')}
                  >
                    {copied === 'new' ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                    {copied === 'new' ? 'Nusxalandi' : 'Nusxalash'}
                  </Button>
                  <Button
                    className="h-10 rounded-full bg-sky px-4 font-semibold text-sky-foreground hover:bg-sky/90"
                    render={
                      <a
                        href={`https://t.me/share/url?url=${encodeURIComponent(absoluteUrl(created.path))}&text=${encodeURIComponent(shareText)}`}
                        target="_blank"
                        rel="noreferrer"
                      />
                    }
                  >
                    <Send className="size-4" aria-hidden="true" />
                    Telegramga yuborish
                  </Button>
                </div>
              </div>
            )}
          </section>

          <section className="rounded-[2rem] border border-border bg-card p-6">
            <h2 className="text-lg font-semibold text-ink">Oxirgi havolalar</h2>
            {shareLinks.length > 0 ? (
              <ul className="mt-4 flex flex-col gap-2.5">
                {shareLinks.slice(0, 5).map((link) => {
                  const expired = new Date(link.expires_at).getTime() <= Date.now()
                  return (
                    <li key={link.id} className="rounded-2xl bg-muted/70 px-4 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-bold text-ink">{link.episode_title ?? 'Epizod'}</p>
                        <span
                          className={cn(
                            'shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold',
                            expired ? 'bg-coral/20 text-coral-foreground' : 'bg-mint/40 text-mint-foreground',
                          )}
                        >
                          {expired ? 'Muddati o‘tgan' : 'Faol'}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-muted-foreground">{formatDate(link.expires_at)} gacha</p>
                        {!expired && (
                          <button
                            type="button"
                            onClick={() => copy(absoluteUrl(`/share/${link.token}`), link.id)}
                            className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                          >
                            {copied === link.id ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
                            {copied === link.id ? 'Nusxalandi' : 'Havolani nusxalash'}
                          </button>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="mt-4 text-sm font-semibold text-muted-foreground">Hali havola yaratilmagan.</p>
            )}
            <Link href="/ochiq-hisobot" className="mt-4 inline-flex text-sm font-bold text-primary hover:underline">
              Ochiq hisobotni ko‘rish
            </Link>
          </section>
        </div>
      </div>
    </div>
  )
}
