import { Clapperboard, Handshake, TrendingUp, TriangleAlert } from 'lucide-react'
import { Reveal } from '@/components/landing/reveal'

const STEPS = [
  {
    number: '01',
    label: 'Muammo',
    icon: TriangleAlert,
    title: 'Korrupsiya urug‘i bolalikda ekiladi',
    text: '“Navbatni buzish”, “birovning narsasini olish” kichik yoshda odatga aylansa, keyinchalik poraxo‘rlik va adolatsizlikka aylanadi. Bog‘chada bu haqda bolaga tushunarli, tizimli kontent deyarli yo‘q.',
    metric: '3–7 yosh — xarakter shakllanadigan eng muhim davr',
    tone: 'bg-coral/15 text-coral-foreground',
    chip: 'bg-coral/20 text-coral-foreground',
    bar: 'bg-coral',
  },
  {
    number: '02',
    label: 'Yechim',
    icon: Clapperboard,
    title: 'Interaktiv video va tanlov',
    text: 'Bola epizodni ko‘radi, qahramon o‘rnida A yoki B ni tanlaydi va oqibatini darhol ko‘radi. Har bir epizod bitta aniq saboq beradi: halollik, adolat, navbat yoki birovning haqi.',
    metric: '3 daqiqalik epizod = 1 aniq saboq',
    tone: 'bg-lilac text-primary',
    chip: 'bg-primary/10 text-primary',
    bar: 'bg-primary',
  },
  {
    number: '03',
    label: 'Natija',
    icon: TrendingUp,
    title: 'Bola o‘zgaradi, katta ko‘radi',
    text: 'Adolatli tanlov foizi vaqt o‘tishi bilan o‘sadi. Ota-ona “Bugungi suhbat” kartochkasi bilan uyda davom ettiradi, tarbiyachi guruh natijasini ko‘radi, hisobot esa hammaga ochiq.',
    metric: 'Adolatli tanlov ulushi oy sayin o‘sadi',
    tone: 'bg-mint/30 text-mint-foreground',
    chip: 'bg-mint/40 text-mint-foreground',
    bar: 'bg-mint',
  },
  {
    number: '04',
    label: 'Hamkorlik',
    icon: Handshake,
    title: 'Bog‘cha, davlat, homiy — birga',
    text: 'Bog‘cha kodi bilan butun guruh bir kunda ulanadi. Davlat va xususiy bog‘chalar, homiylar ochiq kontent kutubxonasini birga kengaytiradi va natijani birga kuzatadi.',
    metric: 'Bitta kod bilan butun guruh',
    tone: 'bg-sun/35 text-sun-foreground',
    chip: 'bg-sun/50 text-sun-foreground',
    bar: 'bg-sun',
  },
]

export function WhySection() {
  return (
    <section id="nega-halolqadam" className="scroll-mt-24 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold uppercase tracking-wide text-primary">Nega HalolQadam?</p>
          <h2 className="mt-3 text-balance text-3xl font-semibold text-ink sm:text-4xl">
            Muammodan natijagacha — bitta yo‘l
          </h2>
          <p className="mt-4 text-pretty text-lg leading-relaxed text-muted-foreground">
            HalolQadam shunchaki video emas. U bola, ota-ona va tarbiyachini bitta maqsad atrofida birlashtiradigan
            tizim.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {STEPS.map((step, index) => (
            <Reveal key={step.number} delay={index * 0.08} className="h-full">
              <article className="relative flex h-full flex-col overflow-hidden rounded-[2rem] border border-border bg-card p-6 shadow-[0_24px_60px_-48px_var(--color-ink)]">
                <span className={`absolute inset-x-0 top-0 h-1.5 ${step.bar}`} aria-hidden="true" />
                <div className="flex items-center justify-between">
                  <span className={`flex size-12 items-center justify-center rounded-2xl ${step.tone}`}>
                    <step.icon className="size-6" aria-hidden="true" />
                  </span>
                  <span className="font-display text-3xl font-semibold text-border" aria-hidden="true">
                    {step.number}
                  </span>
                </div>

                <span className={`mt-5 inline-flex w-fit rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${step.chip}`}>
                  {step.label}
                </span>
                <h3 className="mt-3 text-balance text-xl font-semibold leading-snug text-ink">{step.title}</h3>
                <p className="mt-3 flex-1 text-pretty text-[15px] leading-relaxed text-muted-foreground">{step.text}</p>

                <p className="mt-5 border-t border-dashed border-border pt-4 text-sm font-bold text-foreground/80">
                  {step.metric}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
