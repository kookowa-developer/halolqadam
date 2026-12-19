import { BookOpen, Building2, Check, Globe2, Handshake, HeartHandshake, Landmark, Library, Sparkles } from 'lucide-react'
import { PartnerForm } from '@/components/partners/partner-form'
import { PublicHeader } from '@/components/public-header'
import { SiteFooter } from '@/components/site-footer'

export const metadata = {
  title: 'Hamkorlik',
  description: 'HalolQadam bilan hamkorlik: bog‘chalar, davlat va xususiy tashkilotlar, homiylar uchun paketlar va hamkorlik arizasi.',
}

const PACKAGES = [
  {
    name: 'Hamkor bog‘cha',
    price: 'Bepul',
    icon: Building2,
    tone: 'bg-lilac text-primary',
    features: ['Bog‘cha kodi va cheksiz guruhlar', 'Barcha epizodlar va mini o‘yinlar', 'Tarbiyachi paneli va dars ssenariysi', 'Ochiq hisobotda ishtirok'],
    featured: false,
  },
  {
    name: 'Qo‘llab-quvvatlovchi homiy',
    price: 'Loyiha asosida',
    icon: HeartHandshake,
    tone: 'bg-sun/40 text-sun-foreground',
    features: ['Yangi epizodlar ishlab chiqarish', 'Brending va hamkorlar sahifasida e’tirof', 'Choraklik ta’sir hisoboti', 'Ota-onalar uchun ochiq kechalar'],
    featured: true,
  },
  {
    name: 'Strategik hamkor',
    price: 'Individual',
    icon: Globe2,
    tone: 'bg-mint/40 text-mint-foreground',
    features: ['Tuman yoki tarmoq miqyosida joriy etish', 'Metodik qo‘llanma va o‘qitish', 'Tadqiqot va samaradorlik tahlili', 'Ochiq kontent kutubxonasini birga rivojlantirish'],
    featured: false,
  },
]

const LIBRARY = [
  { icon: BookOpen, title: 'Video ssenariylar', text: 'Har bir epizod uchun tayyor ssenariy va tanlov variantlari' },
  { icon: Sparkles, title: 'Ota-ona savollari', text: '“Bugungi suhbat” uchun 3 savol va 1 uy vazifasi' },
  { icon: Library, title: 'Dars ssenariylari', text: '20 daqiqalik mashg‘ulot rejasi va muhokama savollari' },
]

export default function PartnersPage() {
  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <main>
        <section className="relative overflow-hidden">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
            <div className="blob-1 absolute -left-24 top-0 size-80 bg-primary/15 blur-3xl" />
            <div className="blob-2 absolute -right-20 top-10 size-80 bg-sun/35 blur-3xl" />
          </div>
          <div className="mx-auto max-w-6xl px-4 pb-12 pt-12 sm:px-6 sm:pt-16">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-card px-4 py-2 text-sm font-semibold text-primary shadow-sm">
              <Handshake className="size-4" aria-hidden="true" />
              Hamkorlik
            </span>
            <h1 className="mt-6 max-w-3xl text-balance text-4xl font-semibold leading-[1.08] text-ink sm:text-5xl">
              Birga kengroq qamrovga chiqamiz
            </h1>
            <p className="mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-muted-foreground">
              Har bir yangi bog‘cha — yana o‘nlab bola uchun halollik saboqlari. Davlat va xususiy bog‘chalar, homiylar va
              mahalliy tashkilotlar bilan ochiq kontent kutubxonasini birga kengaytiramiz.
            </p>
            <div className="mt-7 flex flex-wrap gap-2">
              {[
                { icon: Landmark, label: 'Davlat bog‘chalari' },
                { icon: Building2, label: 'Xususiy bog‘chalar' },
                { icon: HeartHandshake, label: 'Homiylar' },
                { icon: Globe2, label: 'Mahalliy tashkilotlar' },
              ].map((item) => (
                <span key={item.label} className="inline-flex items-center gap-2 rounded-full bg-card px-4 py-2 text-sm font-bold text-foreground/80 shadow-sm">
                  <item.icon className="size-4 text-primary" aria-hidden="true" />
                  {item.label}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-6 sm:px-6" aria-label="Hamkorlik paketlari">
          <div className="grid gap-5 lg:grid-cols-3">
            {PACKAGES.map((pkg) => (
              <article
                key={pkg.name}
                className={`relative flex flex-col rounded-[2rem] border p-7 ${
                  pkg.featured ? 'border-primary bg-card shadow-[0_30px_80px_-50px_var(--color-primary)]' : 'border-border bg-card'
                }`}
              >
                {pkg.featured && (
                  <span className="absolute -top-3 left-7 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">
                    Eng ommabop
                  </span>
                )}
                <span className={`flex size-12 items-center justify-center rounded-2xl ${pkg.tone}`}>
                  <pkg.icon className="size-6" aria-hidden="true" />
                </span>
                <h2 className="mt-5 text-2xl font-semibold text-ink">{pkg.name}</h2>
                <p className="mt-1 font-display text-lg font-semibold text-primary">{pkg.price}</p>
                <ul className="mt-5 flex flex-1 flex-col gap-3">
                  {pkg.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-[15px] font-semibold text-foreground/85">
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-mint/40 text-mint-foreground">
                        <Check className="size-3.5" aria-hidden="true" />
                      </span>
                      {feature}
                    </li>
                  ))}
                </ul>
                <a
                  href="#ariza"
                  className={`mt-7 inline-flex h-12 items-center justify-center rounded-full px-6 text-base font-semibold transition-colors ${
                    pkg.featured
                      ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                      : 'border-2 border-border bg-card text-foreground hover:border-primary hover:text-primary'
                  }`}
                >
                  Ariza qoldirish
                </a>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="rounded-[2.5rem] bg-lilac p-7 sm:p-10">
            <div className="max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-wide text-primary">Ochiq kontent kutubxonasi</p>
              <h2 className="mt-2 text-balance text-3xl font-semibold text-ink">Bilim — hammaniki</h2>
              <p className="mt-3 text-pretty leading-relaxed text-foreground/75">
                Ssenariylar, ota-ona savollari va dars rejalari ochiq litsenziya asosida tarqatiladi. Hamkorlar ularni
                o‘z bog‘chalarida erkin qo‘llashi va rivojlantirishi mumkin.
              </p>
            </div>
            <div className="mt-7 grid gap-4 md:grid-cols-3">
              {LIBRARY.map((item) => (
                <div key={item.title} className="rounded-3xl bg-card p-5">
                  <span className="flex size-11 items-center justify-center rounded-2xl bg-lilac text-primary">
                    <item.icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-ink">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="ariza" className="mx-auto max-w-3xl scroll-mt-24 px-4 pb-20 sm:px-6">
          <PartnerForm />
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
