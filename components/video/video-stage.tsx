'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'
import { Play } from 'lucide-react'
import { useFocusVideo } from './focus-video-provider'

export function VideoStage() {
  const { mode, registerSlot, open } = useFocusVideo()
  const slotRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    registerSlot(slotRef.current)
    return () => registerSlot(null)
  }, [registerSlot])

  return (
    <div
      ref={slotRef}
      className="relative aspect-video w-full overflow-hidden rounded-[1.5rem] border-[5px] border-ink bg-ink shadow-[0_30px_80px_-40px_var(--color-ink)]"
    >
      <Image
        src="/videos/intro-poster.jpg"
        alt="HalolQadam tanishtiruv videosidan lavha"
        fill
        priority
        sizes="(min-width: 1024px) 560px, 100vw"
        className="rounded-[1.1rem] object-cover"
      />

      {mode === 'hidden' && (
        <button
          type="button"
          onClick={open}
          aria-label="Videoni qayta ochish va ijro etish"
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[1.1rem] bg-ink/35 text-background outline-none transition-colors hover:bg-ink/45 focus-visible:ring-3 focus-visible:ring-background/70"
        >
          <span className="flex size-16 items-center justify-center rounded-full bg-card text-primary shadow-xl sm:size-20">
            <Play className="size-7 translate-x-0.5 fill-current sm:size-8" aria-hidden="true" />
          </span>
          <span className="rounded-full bg-ink/75 px-4 py-1.5 text-sm font-bold backdrop-blur-md">Videoni ko‘rish</span>
        </button>
      )}
    </div>
  )
}
