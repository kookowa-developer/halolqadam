'use client'

import Image from 'next/image'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight, Check, PlayCircle, Sparkles, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'

const TRUST = ['3–7 yosh uchun', 'Reklamasiz', 'Ota-ona nazorati']

const fadeUp = {
  hidden: { opacity: 0, y: 22 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: 0.08 * i, ease: [0.22, 1, 0.36, 1] as const },
  }),
}

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="blob-1 absolute -left-28 top-8 size-80 bg-primary/15 blur-3xl" />
        <div className="blob-2 absolute -right-24 top-0 size-96 bg-sun/35 blur-3xl" />
        <div className="blob-1 absolute -bottom-28 left-1/3 size-80 bg-mint/25 blur-3xl" />
      </div>

      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-10 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:pb-24 lg:pt-16">
        <div>
          <motion.div variants={fadeUp} initial="hidden" animate="show" custom={0}>
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-card px-4 py-2 text-sm font-semibold text-primary shadow-sm">
              <Sparkles className="size-4" aria-hidden="true" />
              Korrupsiyaga qarshi kurash bog‘chadan boshlanadi
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="show"
            custom={1}
            className="mt-6 text-balance text-4xl font-semibold leading-[1.08] text-ink sm:text-5xl lg:text-6xl"
          >
            Halollikni{' '}
            <span className="relative inline-block rounded-2xl bg-sun/70 px-2 pb-1 text-ink">o‘yin orqali</span>{' '}
            o‘rgatamiz
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="show"
            custom={2}
            className="mt-5 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground"
          >
            3 yoshdan 7 yoshgacha bolalar uchun interaktiv platforma. Bola videoni ko‘radi, qahramon o‘rnida tanlaydi va
            halollik, adolat, rostgo‘ylik hamda birovning haqiga xiyonat qilmaslikni o‘yin orqali o‘zlashtiradi.
          </motion.p>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="show"
            custom={3}
            className="mt-8 flex flex-col gap-3 sm:flex-row"
          >
            <Button
              className="h-13 rounded-full px-7 text-base font-semibold shadow-[0_10px_30px_-10px_var(--color-primary)]"
              render={<Link href="/auth?mode=register" />}
            >
              Boshlash
              <ArrowRight className="size-5" aria-hidden="true" />
            </Button>
            <Button
              variant="outline"
              className="h-13 rounded-full border-2 px-6 text-base font-semibold"
              render={<Link href="/demo" />}
            >
              <PlayCircle className="size-5 text-primary" aria-hidden="true" />
              Taqdimot rejimi
            </Button>
          </motion.div>

          <motion.ul
            variants={fadeUp}
            initial="hidden"
            animate="show"
            custom={4}
            className="mt-7 flex flex-wrap gap-x-6 gap-y-2"
          >
            {TRUST.map((item) => (
              <li key={item} className="flex items-center gap-2 text-sm font-semibold text-foreground/80">
                <span className="flex size-5 items-center justify-center rounded-full bg-mint/40 text-mint-foreground">
                  <Check className="size-3.5" aria-hidden="true" />
                </span>
                {item}
              </li>
            ))}
          </motion.ul>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto w-full max-w-[560px] pb-10 pl-2 sm:pb-14 sm:pl-10"
        >
          <div className="blob-2 absolute inset-x-4 bottom-6 top-4 -z-10 bg-gradient-to-br from-lilac via-card to-sun/30" />

          <Image
            src="/images/hero-kids.png"
            alt="Tarbiyachi va uchta bola planshetda interaktiv epizodni birga tomosha qilmoqda"
            width={1024}
            height={768}
            priority
            className="relative z-10 h-auto w-full rounded-[2.5rem] object-cover mix-blend-multiply"
          />

          <div className="animate-float absolute right-0 top-2 z-20 w-40 rounded-2xl border border-border bg-card p-3 shadow-xl sm:-right-2 sm:w-44">
            <p className="text-xs font-semibold text-muted-foreground">Adolatli tanlov</p>
            <p className="font-display text-2xl font-semibold text-ink">87%</p>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-secondary">
              <div className="h-full w-[87%] rounded-full bg-mint" />
            </div>
          </div>

          <div className="absolute -bottom-1 left-0 z-20 w-[168px] rotate-[-4deg] rounded-[2rem] border-[6px] border-ink bg-card p-1.5 shadow-2xl sm:-left-4 sm:w-[196px]">
            <div className="overflow-hidden rounded-[1.5rem] bg-lilac">
              <div className="flex items-center justify-between px-3 pt-3">
                <div className="flex items-center gap-1.5">
                  <span className="flex size-6 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                    A
                  </span>
                  <span className="text-xs font-bold text-ink">Aziz</span>
                </div>
                <span className="flex items-center gap-1 rounded-full bg-card px-2 py-0.5 text-[11px] font-bold text-sun-foreground">
                  <Star className="size-3 fill-sun text-sun" aria-hidden="true" /> 12
                </span>
              </div>
              <div className="relative mx-3 mt-2 aspect-[4/3] overflow-hidden rounded-2xl">
                <Image src="/images/ep-honesty.png" alt="" fill sizes="200px" className="object-cover" />
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="flex size-10 items-center justify-center rounded-full bg-card/90 shadow-lg">
                    <PlayCircle className="size-6 text-primary" aria-hidden="true" />
                  </span>
                </span>
              </div>
              <p className="px-3 pt-2 text-center text-[11px] font-bold text-ink">Nima qilasan?</p>
              <div className="grid grid-cols-2 gap-1.5 p-3 pt-2">
                <span className="rounded-xl bg-mint px-2 py-2 text-center text-[11px] font-bold leading-tight text-mint-foreground">
                  A · Qaytaraman
                </span>
                <span className="rounded-xl bg-sun px-2 py-2 text-center text-[11px] font-bold leading-tight text-sun-foreground">
                  B · Olaman
                </span>
              </div>
            </div>
          </div>

          <div className="animate-float absolute bottom-6 right-0 z-20 flex items-center gap-2 rounded-2xl border border-border bg-card px-3 py-2 shadow-xl [animation-delay:1.2s] sm:right-2">
            <span className="flex size-8 items-center justify-center rounded-full bg-sun/50">
              <Star className="size-4 fill-sun-foreground text-sun-foreground" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold text-muted-foreground">Bugun</p>
              <p className="text-sm font-bold text-ink">+3 yulduzcha</p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
