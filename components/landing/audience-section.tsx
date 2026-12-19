import Link from 'next/link'
import { ArrowRight, Check, GraduationCap, HeartHandshake } from 'lucide-react'
import { Reveal } from '@/components/landing/reveal'
import { Button } from '@/components/ui/button'

const PARENT_POINTS = [
  'Farzandning yulduzchalari va adolatli tanlov foizi',
  'Kunlik ekran vaqti limiti va yumshoq xayrlashuv',
  '“Bugungi suhbat”: 3 savol va 1 uy vazifasi',
  'Mavzular kesimida o‘sish grafiklari',
]

const TEACHER_POINTS = [
  'Guruh bolalari va umumiy “Adolatli guruh” yulduzchalari',
  'Tayyor dars ssenariysi — 20 daqiqalik mashg‘ulot',
  'Telegramga ulashiladigan muddatli havola',
  'Ochiq hisobotga avtomatik hissa qo‘shish',
]

export function AudienceSection() {
  return (
    <section className="py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold uppercase tracking-wide text-primary">Kimlar uchun</p>
          <h2 className="mt-3 text-balance text-3xl font-semibold text-ink sm:text-4xl">
            Ota-ona va tarbiyachi — bir jamoa
          </h2>
        </Reveal>

        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          <Reveal>
            <article className="flex h-full flex-col rounded-[2.5rem] bg-lilac p-8 sm:p-10">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-card text-primary shadow-sm">
                <HeartHandshake className="size-7" aria-hidden="true" />
              </span>
              <h3 className="mt-6 text-2xl font-semibold text-ink">Ota-onalar uchun</h3>
              <p className="mt-2 text-pretty leading-relaxed text-foreground/70">
                Farzandingiz qanday tanlov qilayotganini ko‘ring va uyda suhbatni davom ettiring.
              </p>
              <ul className="mt-6 flex flex-1 flex-col gap-3">
                {PARENT_POINTS.map((point) => (
                  <li key={point} className="flex items-start gap-3 text-[15px] font-semibold text-foreground/85">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Check className="size-3.5" aria-hidden="true" />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
              <Button
                className="mt-8 h-12 w-fit rounded-full px-6 text-base font-semibold"
                render={<Link href="/parent" />}
              >
                Ota-ona paneli
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </article>
          </Reveal>

          <Reveal delay={0.1}>
            <article className="flex h-full flex-col rounded-[2.5rem] bg-mint/30 p-8 sm:p-10">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-card text-mint-foreground shadow-sm">
                <GraduationCap className="size-7" aria-hidden="true" />
              </span>
              <h3 className="mt-6 text-2xl font-semibold text-ink">Tarbiyachilar uchun</h3>
              <p className="mt-2 text-pretty leading-relaxed text-foreground/70">
                Bir mashg‘ulot — butun guruh uchun. Natijani ota-onalar bilan bir tugma bilan ulashing.
              </p>
              <ul className="mt-6 flex flex-1 flex-col gap-3">
                {TEACHER_POINTS.map((point) => (
                  <li key={point} className="flex items-start gap-3 text-[15px] font-semibold text-foreground/85">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-mint text-mint-foreground">
                      <Check className="size-3.5" aria-hidden="true" />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
              <Button
                variant="outline"
                className="mt-8 h-12 w-fit rounded-full border-2 bg-card px-6 text-base font-semibold"
                render={<Link href="/teacher" />}
              >
                Tarbiyachi paneli
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </article>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
