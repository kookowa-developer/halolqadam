import Link from 'next/link'
import { ArrowRight, PlayCircle } from 'lucide-react'
import { Reveal } from '@/components/landing/reveal'
import { Button } from '@/components/ui/button'

export function CtaBand() {
  return (
    <section className="pb-20 sm:pb-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2.5rem] bg-primary px-6 py-14 text-center sm:px-12 sm:py-16">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <div className="blob-1 absolute -left-16 -top-20 size-64 bg-sun/30 blur-2xl" />
              <div className="blob-2 absolute -bottom-24 -right-10 size-72 bg-mint/25 blur-2xl" />
            </div>
            <div className="relative">
              <h2 className="mx-auto max-w-2xl text-balance text-3xl font-semibold text-primary-foreground sm:text-4xl">
                Bugun birinchi qadamni qo‘ying
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-pretty text-lg leading-relaxed text-primary-foreground/80">
                Ro‘yxatdan o‘ting, bog‘cha kodini kiriting va farzandingiz bilan birinchi epizodni birga ko‘ring.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Button
                  className="h-13 rounded-full bg-card px-7 text-base font-semibold text-primary hover:bg-card/90"
                  render={<Link href="/auth?mode=register" />}
                >
                  Boshlash
                  <ArrowRight className="size-5" aria-hidden="true" />
                </Button>
                <Button
                  variant="outline"
                  className="h-13 rounded-full border-2 border-primary-foreground/40 bg-transparent px-6 text-base font-semibold text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
                  render={<Link href="/demo" />}
                >
                  <PlayCircle className="size-5" aria-hidden="true" />
                  5 daqiqalik taqdimot
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
