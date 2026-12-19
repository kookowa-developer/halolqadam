'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

const SCENES = {
  base: {
    lines: [
      'Aziz bog‘chadan uyga qaytayotgan edi...',
      'Yo‘lda u yerda hamyon ko‘rib qoldi.',
      'Atrofga qaradi — hech kim yo‘q.',
      'Endi nima qiladi?',
    ],
    sky: 'from-sky/70 via-lilac to-card',
    ground: 'bg-mint/50',
    object: 'bg-coral',
  },
  fair: {
    lines: ['Aziz hamyonni egasiga qaytardi.', 'Egasi juda xursand bo‘ldi!', 'Halol bo‘lish — eng katta yutuq!'],
    sky: 'from-sun/50 via-card to-mint/40',
    ground: 'bg-mint/60',
    object: 'bg-mint',
  },
  unfair: {
    lines: ['Aziz hamyonni olib qoldi...', 'Lekin yuragi bezovta bo‘ldi.', 'Halol bo‘lmagan ish hech qachon xursand qilmaydi.'],
    sky: 'from-primary/25 via-lilac to-card',
    ground: 'bg-primary/20',
    object: 'bg-muted-foreground/40',
  },
} as const

export function FallbackScene({
  variant,
  durationSec,
  onDone,
}: {
  variant: keyof typeof SCENES
  durationSec: number
  onDone: () => void
}) {
  const scene = SCENES[variant]
  const [lineIndex, setLineIndex] = useState(0)
  const onDoneRef = useRef(onDone)

  useEffect(() => {
    onDoneRef.current = onDone
  }, [onDone])

  useEffect(() => {
    setLineIndex(0)
    const lineTimer = setInterval(() => {
      setLineIndex((i) => Math.min(i + 1, scene.lines.length - 1))
    }, Math.max(1800, (durationSec * 1000) / scene.lines.length))
    const doneTimer = setTimeout(() => onDoneRef.current(), durationSec * 1000)
    return () => {
      clearInterval(lineTimer)
      clearTimeout(doneTimer)
    }
  }, [variant, durationSec, scene.lines.length])

  return (
    <div className={`relative aspect-video w-full overflow-hidden rounded-[2rem] bg-gradient-to-b ${scene.sky}`}>
      <motion.div
        aria-hidden="true"
        className="absolute right-8 top-6 size-20 rounded-full bg-sun shadow-[0_0_60px_20px_var(--color-sun)]/40"
        animate={{ scale: [1, 1.06, 1] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        aria-hidden="true"
        className="absolute left-10 top-10 h-8 w-24 rounded-full bg-card/80"
        animate={{ x: [0, 30, 0] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        aria-hidden="true"
        className="absolute left-1/2 top-6 h-6 w-16 rounded-full bg-card/70"
        animate={{ x: [0, -24, 0] }}
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
      />

      <div className={`absolute inset-x-0 bottom-0 h-[38%] rounded-t-[50%] ${scene.ground}`} aria-hidden="true" />

      <div className="absolute inset-x-0 bottom-[14%] flex items-end justify-center gap-10 sm:gap-16">
        <motion.div
          className="flex flex-col items-center"
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <div className="relative flex size-16 items-center justify-center rounded-full bg-sun sm:size-20">
            <span className="absolute left-4 top-6 size-2 rounded-full bg-ink sm:left-5 sm:top-7" />
            <span className="absolute right-4 top-6 size-2 rounded-full bg-ink sm:right-5 sm:top-7" />
            <span
              className={`absolute bottom-4 h-2 w-5 rounded-b-full border-b-[3px] border-ink sm:bottom-5 ${
                variant === 'unfair' ? 'rotate-180' : ''
              }`}
            />
          </div>
          <div className="h-16 w-16 rounded-t-[2.5rem] bg-primary sm:h-20 sm:w-20" />
        </motion.div>

        <motion.div
          className={`mb-10 flex size-14 items-center justify-center rounded-2xl shadow-lg sm:size-16 ${scene.object}`}
          animate={{ y: [0, -14, 0], rotate: [0, -6, 6, 0] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          <span className="h-2 w-6 rounded-full bg-sun" />
        </motion.div>

        <motion.div
          className="flex flex-col items-center"
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
        >
          <div className="relative flex size-14 items-center justify-center rounded-full bg-mint sm:size-16">
            <span className="absolute left-3.5 top-5 size-1.5 rounded-full bg-ink sm:left-4 sm:top-6" />
            <span className="absolute right-3.5 top-5 size-1.5 rounded-full bg-ink sm:right-4 sm:top-6" />
            <span className="absolute bottom-3.5 h-1.5 w-4 rounded-b-full border-b-[3px] border-ink sm:bottom-4" />
          </div>
          <div className="h-12 w-14 rounded-t-[2rem] bg-sky sm:h-14 sm:w-16" />
        </motion.div>
      </div>

      <div className="absolute inset-x-4 top-4 flex justify-center sm:top-6">
        <AnimatePresence mode="wait">
          <motion.p
            key={lineIndex}
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            className="max-w-md rounded-3xl bg-card/95 px-5 py-3 text-center font-display text-base font-medium text-ink shadow-lg sm:text-lg"
          >
            {scene.lines[lineIndex]}
          </motion.p>
        </AnimatePresence>
      </div>

      <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden="true">
        {scene.lines.map((_, i) => (
          <span
            key={i}
            className={`h-1.5 rounded-full transition-all ${i === lineIndex ? 'w-6 bg-primary' : 'w-1.5 bg-card/80'}`}
          />
        ))}
      </div>
    </div>
  )
}
