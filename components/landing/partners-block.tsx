import Link from 'next/link'
import { ArrowRight, Building2, Globe2, HeartHandshake, Landmark } from 'lucide-react'
import { Reveal } from '@/components/landing/reveal'
import { Button } from '@/components/ui/button'

const PARTNERS = [
  { icon: Landmark, title: 'Davlat bog‘chalari', text: 'Bog‘cha kodi orqali bepul ulanish va metodik yordam' },
  { icon: Building2, title: 'Xususiy bog‘chalar', text: 'Guruhlar uchun yillik litsenziya va brending' },
  { icon: HeartHandshake, title: 'Homiylar', text: 'Yangi epizodlar va ochiq kontent kutubxonasini qo‘llab-quvvatlash' },
  { icon: Globe2, title: 'Mahalliy tashkilotlar', text: 'Ota-onalar uchun ochiq suhbat kechalari va treninglar' },
]

export function PartnersBlock() {
  return (
    <section id="hamkorlar" className="scroll-mt-24 pb-20 sm:pb-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="rounded-[2.5rem] border border-border bg-card p-8 sm:p-10">
          <Reveal className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="max-w-xl">
              <p className="text-sm font-bold uppercase tracking-wide text-primary">Hamkorlar</p>
              <h2 className="mt-3 text-balance text-3xl font-semibold text-ink sm:text-4xl">
                Birga kengroq qamrovga chiqamiz
              </h2>
              <p className="mt-3 text-pretty leading-relaxed text-muted-foreground">
                Har bir yangi bog‘cha — yana o‘nlab bola uchun halollik saboqlari. Hamkorlik paketlari va ochiq kontent
                kutubxonasi haqida batafsil ma’lumot.
              </p>
            </div>
            <Button className="h-12 w-fit rounded-full px-6 text-base font-semibold" render={<Link href="/hamkorlar" />}>
              Hamkor bo‘lish
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </Reveal>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PARTNERS.map((partner, index) => (
              <Reveal key={partner.title} delay={index * 0.06}>
                <div className="flex h-full flex-col rounded-3xl bg-muted/70 p-5">
                  <span className="flex size-11 items-center justify-center rounded-2xl bg-card text-primary shadow-sm">
                    <partner.icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-ink">{partner.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{partner.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
