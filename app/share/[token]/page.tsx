import Link from 'next/link'
import { CalendarClock, Clock, Link2Off, Play, Star, Users } from 'lucide-react'
import { KidAvatar } from '@/components/kid-avatar'
import { PublicHeader } from '@/components/public-header'
import { formatDateLong as formatDate } from '@/lib/format'
import { getGroupChildren, getShareByToken } from '@/lib/queries'
import { TOPIC_LABELS, TOPIC_TONE } from '@/lib/types'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Ulashilgan dars' }

const TONE_CLASS: Record<string, string> = {
  primary: 'bg-primary text-primary-foreground',
  sun: 'bg-sun text-sun-foreground',
  mint: 'bg-mint text-mint-foreground',
  sky: 'bg-sky text-sky-foreground',
}

export default async function SharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const share = getShareByToken(token)

  if (!share) {
    return (
      <div className="min-h-screen bg-background">
        <PublicHeader />
        <main className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
          <span className="flex size-20 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Link2Off className="size-10" aria-hidden="true" />
          </span>
          <h1 className="mt-6 text-3xl font-semibold text-ink">Havola topilmadi</h1>
          <p className="mt-3 text-pretty leading-relaxed text-muted-foreground">
            Bu havola o‘chirilgan yoki noto‘g‘ri kiritilgan. Tarbiyachidan yangi havola so‘rang.
          </p>
          <Link href="/" className="mt-7 inline-flex h-12 items-center rounded-full bg-primary px-6 font-semibold text-primary-foreground">
            Bosh sahifa
          </Link>
        </main>
      </div>
    )
  }

  const expired = new Date(share.expires_at).getTime() <= Date.now()
  const children = getGroupChildren(share.group_id)
  const totalStars = children.reduce((sum, child) => sum + child.stars_count, 0)

  if (expired) {
    return (
      <div className="min-h-screen bg-background">
        <PublicHeader />
        <main className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
          <span className="flex size-20 items-center justify-center rounded-full bg-sun/40 text-sun-foreground">
            <CalendarClock className="size-10" aria-hidden="true" />
          </span>
          <h1 className="mt-6 text-3xl font-semibold text-ink">Havola muddati tugagan</h1>
          <p className="mt-3 text-pretty leading-relaxed text-muted-foreground">
            {share.group_name} guruhi uchun bu havola {formatDate(share.expires_at)} da yopilgan. Tarbiyachidan yangi havola
            so‘rang.
          </p>
          <Link href="/" className="mt-7 inline-flex h-12 items-center rounded-full bg-primary px-6 font-semibold text-primary-foreground">
            Bosh sahifa
          </Link>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="rounded-[2.5rem] border border-border bg-card p-7 shadow-[0_30px_80px_-50px_var(--color-primary)] sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-lilac px-4 py-1.5 text-sm font-bold text-primary">
              <Users className="size-4" aria-hidden="true" />
              {share.group_name} · {share.kg_name}
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
              <Clock className="size-4" aria-hidden="true" />
              {formatDate(share.expires_at)} gacha amal qiladi
            </span>
          </div>

          <h1 className="mt-6 text-balance text-3xl font-semibold text-ink sm:text-4xl">
            {share.episode_title ?? 'HalolQadam darsi'}
          </h1>
          {share.episode_topic && (
            <span
              className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-bold ${TONE_CLASS[TOPIC_TONE[share.episode_topic]]}`}
            >
              {TOPIC_LABELS[share.episode_topic]}
            </span>
          )}
          <p className="mt-4 text-pretty text-lg leading-relaxed text-muted-foreground">
            Tarbiyachi bu darsni guruh uchun ulashdi. Farzandingiz bilan birga epizodni ko‘ring, tanlovni muhokama qiling va
            “Bugungi suhbat” savollariga javob toping.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            {share.episode_id && (
              <Link
                href={`/play?episode=${share.episode_id}`}
                className="inline-flex h-13 items-center justify-center gap-2 rounded-full bg-primary px-7 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Play className="size-5 fill-current" aria-hidden="true" />
                Epizodni boshlash
              </Link>
            )}
            <Link
              href="/ochiq-hisobot"
              className="inline-flex h-13 items-center justify-center rounded-full border-2 border-border px-6 text-base font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
            >
              Ochiq hisobot
            </Link>
          </div>

          <div className="mt-9 rounded-[2rem] bg-lilac p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-primary">“Adolatli guruh” yulduzchalari</p>
                <p className="mt-1 font-display text-4xl font-semibold text-ink">{totalStars}</p>
              </div>
              <span className="flex size-14 items-center justify-center rounded-full bg-card text-sun-foreground shadow-sm">
                <Star className="size-7 fill-sun" aria-hidden="true" />
              </span>
            </div>

            {children.length > 0 && (
              <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                {children.slice(0, 8).map((child) => (
                  <li key={child.id} className="flex items-center gap-2.5 rounded-2xl bg-card px-3 py-2">
                    <KidAvatar avatarId={child.avatar_id} size="sm" />
                    <span className="flex-1 text-sm font-bold text-ink">{child.nickname}</span>
                    <span className="flex items-center gap-1 text-sm font-bold text-sun-foreground">
                      <Star className="size-3.5 fill-sun text-sun" aria-hidden="true" />
                      {child.stars_count}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
