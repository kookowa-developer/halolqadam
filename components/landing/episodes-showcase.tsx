import Image from 'next/image'
import Link from 'next/link'
import { Clock, Play } from 'lucide-react'
import { Reveal } from '@/components/landing/reveal'
import { TOPIC_LABELS, TOPIC_TONE, type Episode } from '@/lib/types'

const TONE_CLASS: Record<string, string> = {
  primary: 'bg-primary text-primary-foreground',
  sun: 'bg-sun text-sun-foreground',
  mint: 'bg-mint text-mint-foreground',
  sky: 'bg-sky text-sky-foreground',
}

export function EpisodesShowcase({ episodes }: { episodes: Episode[] }) {
  return (
    <section id="epizodlar" className="scroll-mt-24 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p className="text-sm font-bold uppercase tracking-wide text-primary">Mashhur epizodlar</p>
            <h2 className="mt-3 text-balance text-3xl font-semibold text-ink sm:text-4xl">
              Har bir epizod — bitta aniq saboq
            </h2>
          </div>
          <p className="max-w-sm text-pretty leading-relaxed text-muted-foreground">
            Video belgilangan daqiqada to‘xtaydi va bola o‘zi tanlaydi. Tanlovga qarab hikoya davom etadi.
          </p>
        </Reveal>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {episodes.map((episode, index) => (
            <Reveal key={episode.id} delay={index * 0.08} className="h-full">
              <article className="group flex h-full flex-col overflow-hidden rounded-[2rem] border border-border bg-card shadow-[0_24px_60px_-48px_var(--color-ink)] transition-transform duration-300 hover:-translate-y-1">
                <div className="relative aspect-[4/3] overflow-hidden bg-lilac">
                  {episode.cover_image ? (
                    <Image
                      src={episode.cover_image}
                      alt={`${episode.title} epizodi muqovasi`}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-gradient-to-br from-lilac to-sun/40">
                      <Play className="size-12 text-primary" aria-hidden="true" />
                    </div>
                  )}
                  <span
                    className={`absolute left-4 top-4 rounded-full px-3 py-1 text-xs font-bold ${TONE_CLASS[TOPIC_TONE[episode.topic]]}`}
                  >
                    {TOPIC_LABELS[episode.topic]}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <h3 className="text-balance text-xl font-semibold text-ink">{episode.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                    {episode.age_min}–{episode.age_max} yosh · {episode.pause_at_sec}-soniyada tanlov
                  </p>
                  <div className="mt-5 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
                      <Clock className="size-4" aria-hidden="true" />
                      ~3 daqiqa
                    </span>
                    <Link
                      href={`/play?episode=${episode.id}`}
                      className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                    >
                      <Play className="size-4 fill-current" aria-hidden="true" />
                      O‘ynash
                    </Link>
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
