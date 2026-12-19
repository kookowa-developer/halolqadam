import { KeyRound, MonitorPlay, MessagesSquare } from 'lucide-react'
import { Reveal } from '@/components/landing/reveal'

const STEPS = [
  {
    icon: KeyRound,
    title: 'Bog‘cha kodi bilan qo‘shiling',
    text: 'Tarbiyachi yoki ota-ona ro‘yxatdan o‘tadi va bog‘cha kodini kiritadi. Guruh bir zumda platformaga ulanadi.',
    tone: 'bg-lilac text-primary',
  },
  {
    icon: MonitorPlay,
    title: 'Bola o‘ynaydi va tanlaydi',
    text: 'Bola rejimida katta tugmalar, ortiqcha matn yo‘q. Video belgilangan daqiqada to‘xtaydi va A yoki B tanlovini so‘raydi.',
    tone: 'bg-sun/40 text-sun-foreground',
  },
  {
    icon: MessagesSquare,
    title: 'Natijani birga muhokama qilasiz',
    text: 'Ota-ona panelida “Bugungi suhbat” savollari, tarbiyachi panelida guruh yulduzchalari va ulashish havolasi paydo bo‘ladi.',
    tone: 'bg-mint/40 text-mint-foreground',
  },
]

export function HowItWorks() {
  return (
    <section id="qanday-ishlaydi" className="scroll-mt-24 bg-lilac/50 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold uppercase tracking-wide text-primary">Qanday ishlaydi</p>
          <h2 className="mt-3 text-balance text-3xl font-semibold text-ink sm:text-4xl">Uch qadamda boshlanadi</h2>
          <p className="mt-4 text-pretty text-lg leading-relaxed text-muted-foreground">
            Texnik bilim kerak emas. Telefon yoki planshet yetarli.
          </p>
        </Reveal>

        <ol className="mt-12 grid gap-5 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <Reveal key={step.title} delay={index * 0.1} className="h-full">
              <li className="flex h-full flex-col rounded-[2rem] bg-card p-7 shadow-[0_24px_60px_-48px_var(--color-ink)]">
                <div className="flex items-center justify-between">
                  <span className={`flex size-14 items-center justify-center rounded-2xl ${step.tone}`}>
                    <step.icon className="size-7" aria-hidden="true" />
                  </span>
                  <span className="font-display text-5xl font-semibold leading-none text-primary/15" aria-hidden="true">
                    {index + 1}
                  </span>
                </div>
                <h3 className="mt-6 text-xl font-semibold text-ink">{step.title}</h3>
                <p className="mt-3 text-pretty leading-relaxed text-muted-foreground">{step.text}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  )
}
