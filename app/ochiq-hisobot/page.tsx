import Link from 'next/link'
import { Baby, Building2, Clapperboard, Scale, ShieldCheck, Star, Target } from 'lucide-react'
import { PublicHeader } from '@/components/public-header'
import { ReportCharts } from '@/components/report/report-charts'
import { SiteFooter } from '@/components/site-footer'
import { formatDateLong } from '@/lib/format'
import { getPublicStats } from '@/lib/queries'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Ochiq hisobot',
  description: 'HalolQadam platformasining ochiq, anonim statistikasi: bolalar, bog‘chalar, adolatli tanlov foizi va oylik dinamika.',
}

export default function OpenReportPage() {
  const stats = getPublicStats()
  const updatedAt = formatDateLong(new Date().toISOString())

  const kpis = [
    { label: 'Bolalar', value: stats.children, icon: Baby, tone: 'bg-lilac text-primary' },
    { label: 'Bog‘chalar', value: stats.kindergartens, icon: Building2, tone: 'bg-sun/40 text-sun-foreground' },
    { label: 'Urinishlar', value: stats.attempts, icon: Target, tone: 'bg-sky/40 text-sky-foreground' },
    { label: 'Adolatli tanlov', value: `${stats.fairPercent}%`, icon: Scale, tone: 'bg-mint/40 text-mint-foreground' },
    { label: 'Yulduzchalar', value: stats.stars, icon: Star, tone: 'bg-sun/40 text-sun-foreground' },
    { label: 'Epizodlar', value: stats.episodes, icon: Clapperboard, tone: 'bg-lilac text-primary' },
  ]

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-wide text-primary">Shaffoflik</p>
            <h1 className="mt-2 text-balance text-4xl font-semibold text-ink sm:text-5xl">Ochiq hisobot</h1>
            <p className="mt-4 text-pretty text-lg leading-relaxed text-muted-foreground">
              Bu sahifani hamma ko‘ra oladi. Barcha ma’lumotlar anonim: bolalarning ismlari, bog‘chalar nomi va shaxsiy
              ma’lumotlar ko‘rsatilmaydi.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-2xl border border-border bg-card px-4 py-3 text-sm font-semibold text-muted-foreground">
            <ShieldCheck className="size-4 text-mint-foreground" aria-hidden="true" />
            Yangilandi: {updatedAt}
          </div>
        </div>

        <section className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6" aria-label="Umumiy statistika">
          {kpis.map((kpi) => (
            <div key={kpi.label} className="rounded-[1.75rem] border border-border bg-card p-5">
              <span className={`flex size-10 items-center justify-center rounded-2xl ${kpi.tone}`}>
                <kpi.icon className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-4 font-display text-3xl font-semibold leading-none text-ink">{kpi.value}</p>
              <p className="mt-1.5 text-sm font-semibold text-muted-foreground">{kpi.label}</p>
            </div>
          ))}
        </section>

        <section className="mt-6">
          <ReportCharts stats={stats} />
        </section>

        <section className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="rounded-[2rem] border border-border bg-card p-6 sm:p-7">
            <h2 className="text-xl font-semibold text-ink">Mavzular kesimida natijalar</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    <th className="py-2.5 pr-4">Mavzu</th>
                    <th className="py-2.5 pr-4">Urinishlar</th>
                    <th className="py-2.5">Adolatli tanlov</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.byTopic.map((topic) => (
                    <tr key={topic.topic} className="border-b border-border/60 last:border-0">
                      <td className="py-3 pr-4 font-bold text-ink">{topic.label}</td>
                      <td className="py-3 pr-4 font-semibold text-muted-foreground">{topic.attempts}</td>
                      <td className="py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-2 w-28 overflow-hidden rounded-full bg-muted">
                            <div className="h-full rounded-full bg-mint" style={{ width: `${topic.fairPercent}%` }} />
                          </div>
                          <span className="font-bold text-ink">{topic.attempts > 0 ? `${topic.fairPercent}%` : '—'}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-5 rounded-[2rem] bg-lilac p-6 sm:p-7">
            <div>
              <h2 className="text-xl font-semibold text-ink">Metodologiya</h2>
              <ul className="mt-4 flex flex-col gap-2.5 text-sm font-semibold leading-relaxed text-foreground/80">
                <li>· Har bir urinish — bola epizodda A yoki B tanlovini qilgan payt.</li>
                <li>· “Adolatli tanlov” — epizodda belgilangan halol javobning tanlanishi.</li>
                <li>· Ma’lumotlar anonim tarzda yig‘iladi va faqat jamlangan ko‘rinishda chiqariladi.</li>
                <li>· Admin harakatlari audit jurnalida qayd etiladi.</li>
              </ul>
            </div>
            <Link
              href="/demo"
              className="inline-flex h-12 w-fit items-center justify-center rounded-full bg-primary px-6 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Taqdimot rejimida ko‘rish
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
