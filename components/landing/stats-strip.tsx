import Link from 'next/link'
import { ArrowUpRight, Baby, Building2, Clapperboard, Scale } from 'lucide-react'
import type { PublicStats } from '@/lib/types'

export function StatsStrip({ stats }: { stats: PublicStats }) {
  const items = [
    { label: 'Bolalar', value: stats.children, icon: Baby, tone: 'bg-lilac text-primary' },
    { label: 'Bog‘chalar', value: stats.kindergartens, icon: Building2, tone: 'bg-sun/40 text-sun-foreground' },
    { label: 'Adolatli tanlov', value: `${stats.fairPercent}%`, icon: Scale, tone: 'bg-mint/40 text-mint-foreground' },
    { label: 'Epizodlar', value: stats.episodes, icon: Clapperboard, tone: 'bg-sky/40 text-sky-foreground' },
  ]

  return (
    <section aria-label="Jonli ta’sir ko‘rsatkichlari" className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="rounded-[2rem] border border-border bg-card p-5 shadow-[0_20px_60px_-40px_var(--color-primary)] sm:p-7">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-primary">Jonli ta’sir ko‘rsatkichlari</p>
            <h2 className="mt-1 text-2xl font-semibold text-ink">Platformadagi haqiqiy natijalar</h2>
          </div>
          <Link
            href="/ochiq-hisobot"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            Ochiq hisobotni ko‘rish
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {items.map((item) => (
            <div key={item.label} className="flex items-center gap-3 rounded-2xl bg-muted/70 p-4">
              <span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${item.tone}`}>
                <item.icon className="size-5" aria-hidden="true" />
              </span>
              <div>
                <dd className="font-display text-2xl font-semibold leading-none text-ink">{item.value}</dd>
                <dt className="mt-1 text-sm font-semibold text-muted-foreground">{item.label}</dt>
              </div>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
