'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  Clock,
  Gamepad2,
  Home,
  Moon,
  Play,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { FallbackScene } from '@/components/play/fallback-scene'
import { KidAvatar } from '@/components/kid-avatar'
import { Button } from '@/components/ui/button'
import { useVoiceCommands } from '@/components/voice/use-voice-command'
import { useVoice, type VoiceCommandDef } from '@/components/voice/voice-provider'
import { TOPIC_LABELS, TOPIC_TONE, type ChildProfile, type Episode } from '@/lib/types'

type Stage = 'pick' | 'intro' | 'play' | 'choice' | 'outcome' | 'result' | 'goodbye'

const TONE_CLASS: Record<string, string> = {
  primary: 'bg-primary text-primary-foreground',
  sun: 'bg-sun text-sun-foreground',
  mint: 'bg-mint text-mint-foreground',
  sky: 'bg-sky text-sky-foreground',
}

function formatTime(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export function PlayClient({
  episodes,
  child,
  isGuest,
  demo,
  initialEpisodeId,
}: {
  episodes: Episode[]
  child: ChildProfile
  isGuest: boolean
  demo: boolean
  initialEpisodeId?: string
}) {
  const router = useRouter()
  const initialEpisode = initialEpisodeId ? (episodes.find((item) => item.id === initialEpisodeId) ?? null) : null
  const [stage, setStage] = useState<Stage>(initialEpisode ? 'intro' : 'pick')
  const [episode, setEpisode] = useState<Episode | null>(initialEpisode)
  const [chosen, setChosen] = useState<'A' | 'B' | null>(null)
  const [result, setResult] = useState<{ isFair: boolean; starsEarned: number; fairOption: 'A' | 'B' } | null>(null)
  const [stars, setStars] = useState(child.stars_count)
  const [soundOn, setSoundOn] = useState(true)
  const [progress, setProgress] = useState(0)
  const [remaining, setRemaining] = useState(child.screen_limit_min * 60)
  const [saving, setSaving] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const outcomeVideoRef = useRef<HTMLVideoElement>(null)

  const { speak: voiceSpeak } = useVoice()
  const speak = useCallback(
    (text: string) => {
      if (!soundOn) return
      voiceSpeak(text, { queue: true })
    },
    [soundOn, voiceSpeak],
  )

  useEffect(() => {
    const key = `hq_play_started_${child.id}`
    let started = Number(sessionStorage.getItem(key) ?? 0)
    if (!started || Number.isNaN(started)) {
      started = Date.now()
      sessionStorage.setItem(key, String(started))
    }
    const limitSec = child.screen_limit_min * 60
    const tick = () => {
      const left = limitSec - (Date.now() - started) / 1000
      setRemaining(left)
      if (left <= 0) setStage((current) => (current === 'goodbye' ? current : 'goodbye'))
    }
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [child.id, child.screen_limit_min])

  useEffect(() => {
    if (stage === 'goodbye' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
  }, [stage])

  useEffect(() => {
    if (stage === 'choice' && episode) {
      speak(`Nima qilasan? A: ${episode.choice_a_label}. Yoki B: ${episode.choice_b_label}. «A» yoki «B» deb javob bering.`)
    }
  }, [stage, episode, speak])

  useEffect(() => {
    if (stage === 'outcome' && episode && chosen) {
      const label = chosen === 'A' ? episode.choice_a_label : episode.choice_b_label
      speak(`Tanlovingiz: ${label}.`)
    }
  }, [stage, chosen, episode, speak])

  useEffect(() => {
    if (stage === 'result' && result && episode) {
      const fair = episode.fair_option === 'A' ? episode.choice_a_label : episode.choice_b_label
      speak(
        result.isFair
          ? `Ajoyib tanlov! Sen halol yo‘lni tanlading. ${result.starsEarned} yulduzcha olding. Yana o‘ynash uchun «Yana o‘ynash» deb ayting.`
          : `Rahmat, o‘ylab ko‘rdik! To‘g‘ri yo‘l: ${fair}. ${result.starsEarned} yulduzcha olding. Yana o‘ynash uchun «Yana o‘ynash» deb ayting.`,
      )
    }
  }, [stage, result, episode, speak])

  function startEpisode(next: Episode) {
    setEpisode(next)
    setChosen(null)
    setResult(null)
    setProgress(0)
    setStage('play')
    speak(next.title)
  }

  function handleTimeUpdate() {
    const video = videoRef.current
    if (!video || !episode) return
    setProgress(Math.min(100, (video.currentTime / episode.pause_at_sec) * 100))
    if (video.currentTime >= episode.pause_at_sec) {
      video.pause()
      setStage('choice')
    }
  }

  async function choose(option: 'A' | 'B') {
    if (!episode || saving) return
    setChosen(option)
    setSaving(true)
    try {
      const res = await fetch('/api/attempts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ episode_id: episode.id, chosen_option: option, child_id: child.id, demo }),
      })
      const data = await res.json()
      if (res.ok) {
        setResult({ isFair: data.isFair, starsEarned: data.starsEarned, fairOption: data.fairOption })
        setStars((prev) => prev + data.starsEarned)
      } else {
        const isFair = option === episode.fair_option
        setResult({ isFair, starsEarned: isFair ? 3 : 1, fairOption: episode.fair_option })
      }
    } catch {
      const isFair = option === episode.fair_option
      setResult({ isFair, starsEarned: isFair ? 3 : 1, fairOption: episode.fair_option })
    } finally {
      setSaving(false)
      setStage('outcome')
    }
  }

  function resetToPicker() {
    setStage('pick')
    setEpisode(null)
    setChosen(null)
    setResult(null)
    setProgress(0)
  }

  const voiceCommands: VoiceCommandDef[] = []
  if (stage === 'pick') {
    for (const item of episodes) {
      voiceCommands.push({
        id: `play-episode-${item.id}`,
        label: item.title,
        phrases: [item.title, `${TOPIC_LABELS[item.topic]} epizodi`],
        handler: () => startEpisode(item),
      })
    }
  } else if (stage === 'intro' && episode) {
    voiceCommands.push({
      id: 'play-start',
      label: 'Boshlash',
      phrases: ['boshlash', 'boshla', 'epizodni boshlash', 'oynash'],
      handler: () => startEpisode(episode),
    })
  } else if (stage === 'choice' && episode) {
    voiceCommands.push({
      id: 'play-choice-a',
      label: episode.choice_a_label,
      phrases: ['a', 'a varianti', 'birinchi variant', 'chap', episode.choice_a_label],
      handler: () => void choose('A'),
    })
    voiceCommands.push({
      id: 'play-choice-b',
      label: episode.choice_b_label,
      phrases: ['b', 'b varianti', 'ikkinchi variant', 'ong', episode.choice_b_label],
      handler: () => void choose('B'),
    })
  } else if (stage === 'outcome') {
    voiceCommands.push({
      id: 'play-outcome-continue',
      label: 'Davom etish',
      phrases: ['davom etish', 'davom', 'natijani korish'],
      handler: () => setStage('result'),
    })
  } else if (stage === 'result') {
    voiceCommands.push({
      id: 'play-again',
      label: 'Yana o‘ynash',
      phrases: ['yana oynash', 'yana', 'qaytadan', 'boshidan'],
      handler: resetToPicker,
    })
    voiceCommands.push({
      id: 'play-mini-games',
      label: 'Mini o‘yin',
      phrases: ['mini oyin', 'mini oyinlar', 'oyinlarga ot'],
      handler: () => router.push('/play/game'),
    })
  }
  useVoiceCommands(voiceCommands)

  const outcomeUrl = chosen && episode ? (chosen === 'A' ? episode.choice_a_video_url : episode.choice_b_video_url) : null
  const fairLabel = episode ? (episode.fair_option === 'A' ? episode.choice_a_label : episode.choice_b_label) : ''

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-lilac/60 via-background to-sun/20">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-2.5">
            {stage === 'pick' ? (
              <Link
                href="/"
                className="flex size-10 items-center justify-center rounded-full bg-card text-foreground shadow-sm"
                aria-label="Bosh sahifa"
              >
                <Home className="size-5" aria-hidden="true" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={resetToPicker}
                className="flex size-10 items-center justify-center rounded-full bg-card text-foreground shadow-sm"
                aria-label="Epizodlar ro‘yxatiga qaytish"
              >
                <ArrowLeft className="size-5" aria-hidden="true" />
              </button>
            )}
            <KidAvatar avatarId={child.avatar_id} size="sm" />
            <div className="leading-tight">
              <p className="text-sm font-bold text-ink">{child.nickname}</p>
              <p className="text-xs font-semibold text-muted-foreground">{isGuest ? 'Mehmon rejimi' : 'Bola rejimi'}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 rounded-full bg-sun/40 px-3 py-1.5 text-sm font-bold text-sun-foreground">
              <Star className="size-4 fill-sun-foreground" aria-hidden="true" />
              {stars}
            </span>
            <span className="hidden items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-sm font-bold text-muted-foreground shadow-sm sm:flex">
              <Clock className="size-4" aria-hidden="true" />
              {formatTime(remaining)}
            </span>
            <button
              type="button"
              onClick={() => {
                setSoundOn((v) => !v)
                if (soundOn && typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel()
              }}
              className="flex size-10 items-center justify-center rounded-full bg-card text-foreground shadow-sm"
              aria-label={soundOn ? 'Ovozni o‘chirish' : 'Ovozni yoqish'}
              aria-pressed={soundOn}
            >
              {soundOn ? <Volume2 className="size-5" aria-hidden="true" /> : <VolumeX className="size-5" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
        <AnimatePresence mode="wait">
          {stage === 'pick' && (
            <motion.section
              key="pick"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3 }}
            >
              <h1 className="text-center text-3xl font-semibold text-ink sm:text-4xl">Bugun nimani o‘ynaymiz?</h1>
              <p className="mt-2 text-center text-base font-semibold text-muted-foreground">
                Bitta epizodni tanla va qahramonga yordam ber
              </p>

              <div className="mt-8 grid gap-5 sm:grid-cols-2">
                {episodes.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => startEpisode(item)}
                    aria-label={`${item.title}. ${TOPIC_LABELS[item.topic]} mavzusi, ${item.age_min}–${item.age_max} yosh. Ochish uchun bosing.`}
                    data-voice={`${item.title} | ${TOPIC_LABELS[item.topic]} epizodi`}
                    className="group overflow-hidden rounded-[2rem] border-2 border-transparent bg-card text-left shadow-[0_24px_60px_-40px_var(--color-ink)] transition-all hover:-translate-y-1 hover:border-primary/40 focus-visible:border-primary"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-lilac">
                      {item.cover_image ? (
                        <Image
                          src={item.cover_image}
                          alt=""
                          fill
                          sizes="(max-width: 640px) 100vw, 50vw"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <Play className="size-12 text-primary" aria-hidden="true" />
                        </div>
                      )}
                      <span
                        className={`absolute left-4 top-4 rounded-full px-3 py-1 text-xs font-bold ${TONE_CLASS[TOPIC_TONE[item.topic]]}`}
                      >
                        {TOPIC_LABELS[item.topic]}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 p-5">
                      <div>
                        <h2 className="text-xl font-semibold text-ink">{item.title}</h2>
                        <p className="mt-1 text-sm font-semibold text-muted-foreground">
                          {item.age_min}–{item.age_max} yosh
                        </p>
                      </div>
                      <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform group-hover:scale-110">
                        <Play className="size-6 fill-current" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
                <Button
                  variant="outline"
                  className="h-12 rounded-full border-2 px-6 text-base font-semibold"
                  render={<Link href="/play/game" />}
                >
                  <Gamepad2 className="size-5 text-primary" aria-hidden="true" />
                  Mini o‘yinlar
                </Button>
                <Link href="/auth" className="text-sm font-semibold text-muted-foreground hover:text-primary">
                  Kattalar uchun kirish
                </Link>
              </div>
            </motion.section>
          )}

          {stage === 'intro' && episode && (
            <motion.section
              key="intro"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3 }}
              className="mx-auto max-w-2xl"
            >
              <div className="overflow-hidden rounded-[2.5rem] bg-card shadow-xl">
                <div className="relative aspect-[16/9] bg-lilac">
                  {episode.cover_image ? (
                    <Image src={episode.cover_image} alt="" fill sizes="(max-width: 768px) 100vw, 672px" className="object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <Play className="size-14 text-primary" aria-hidden="true" />
                    </div>
                  )}
                  <span
                    className={`absolute left-5 top-5 rounded-full px-3 py-1 text-xs font-bold ${TONE_CLASS[TOPIC_TONE[episode.topic]]}`}
                  >
                    {TOPIC_LABELS[episode.topic]}
                  </span>
                </div>
                <div className="p-7 text-center sm:p-9">
                  <h1 className="text-balance text-3xl font-semibold text-ink sm:text-4xl">{episode.title}</h1>
                  <p className="mt-2 text-base font-semibold text-muted-foreground">
                    {episode.age_min}–{episode.age_max} yosh · ~3 daqiqa
                  </p>
                  <Button
                    className="mt-7 h-16 w-full rounded-full text-xl font-bold sm:w-auto sm:px-12"
                    onClick={() => startEpisode(episode)}
                  >
                    <Play className="size-6 fill-current" aria-hidden="true" />
                    Boshlash
                  </Button>
                </div>
              </div>
            </motion.section>
          )}

          {stage === 'play' && episode && (
            <motion.section
              key="play"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.3 }}
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <h1 className="text-2xl font-semibold text-ink sm:text-3xl">{episode.title}</h1>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${TONE_CLASS[TOPIC_TONE[episode.topic]]}`}>
                  {TOPIC_LABELS[episode.topic]}
                </span>
              </div>

              <div className="overflow-hidden rounded-[2rem] bg-ink shadow-2xl">
                {episode.base_video_url ? (
                  <video
                    ref={videoRef}
                    src={episode.base_video_url}
                    className="aspect-video w-full bg-ink object-contain"
                    autoPlay
                    playsInline
                    muted={!soundOn}
                    onTimeUpdate={handleTimeUpdate}
                    onEnded={() => setStage('choice')}
                  />
                ) : (
                  <FallbackScene variant="base" durationSec={episode.pause_at_sec} onDone={() => setStage('choice')} />
                )}
              </div>

              <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-card shadow-inner">
                <div className="h-full rounded-full bg-primary transition-all duration-300" style={{ width: `${progress}%` }} />
              </div>
              <p className="mt-3 text-center text-sm font-semibold text-muted-foreground">
                Diqqat bilan tomosha qil — keyin sen tanlaysan
              </p>
            </motion.section>
          )}

          {stage === 'choice' && episode && (
            <motion.section
              key="choice"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3 }}
            >
              <div className="rounded-[2rem] bg-card p-6 text-center shadow-xl sm:p-8">
                <span className="inline-flex items-center gap-2 rounded-full bg-sun/40 px-4 py-1.5 text-sm font-bold text-sun-foreground">
                  <Star className="size-4 fill-sun-foreground" aria-hidden="true" />
                  Endi sen qaror qilasan
                </span>
                <h1 className="mt-4 text-balance text-3xl font-semibold text-ink sm:text-4xl">Nima qilasan?</h1>
                <p className="mt-2 text-base font-semibold text-muted-foreground">Bitta katta tugmani tanla</p>

                <div className="mt-7 grid gap-4 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => choose('A')}
                    data-voice={`a | birinchi variant | ${episode.choice_a_label}`}
                    className="flex min-h-36 flex-col items-center justify-center gap-3 rounded-[2rem] bg-mint p-6 text-mint-foreground shadow-[0_10px_0_0_oklch(0.68_0.14_160)] transition-all hover:brightness-105 active:translate-y-1 active:shadow-[0_6px_0_0_oklch(0.68_0.14_160)] disabled:opacity-60"
                  >
                    <span className="flex size-12 items-center justify-center rounded-full bg-card/80 font-display text-2xl font-semibold text-mint-foreground">
                      A
                    </span>
                    <span className="text-balance text-xl font-bold leading-snug sm:text-2xl">{episode.choice_a_label}</span>
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => choose('B')}
                    data-voice={`b | ikkinchi variant | ${episode.choice_b_label}`}
                    className="flex min-h-36 flex-col items-center justify-center gap-3 rounded-[2rem] bg-sun p-6 text-sun-foreground shadow-[0_10px_0_0_oklch(0.76_0.14_85)] transition-all hover:brightness-105 active:translate-y-1 active:shadow-[0_6px_0_0_oklch(0.76_0.14_85)] disabled:opacity-60"
                  >
                    <span className="flex size-12 items-center justify-center rounded-full bg-card/80 font-display text-2xl font-semibold text-sun-foreground">
                      B
                    </span>
                    <span className="text-balance text-xl font-bold leading-snug sm:text-2xl">{episode.choice_b_label}</span>
                  </button>
                </div>
              </div>
            </motion.section>
          )}

          {stage === 'outcome' && episode && chosen && (
            <motion.section
              key="outcome"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.3 }}
            >
              <div className="overflow-hidden rounded-[2rem] bg-ink shadow-2xl">
                {outcomeUrl ? (
                  <video
                    ref={outcomeVideoRef}
                    src={outcomeUrl}
                    className="aspect-video w-full bg-ink object-contain"
                    autoPlay
                    playsInline
                    muted={!soundOn}
                    onEnded={() => setStage('result')}
                  />
                ) : (
                  <FallbackScene
                    variant={result?.isFair ? 'fair' : 'unfair'}
                    durationSec={7}
                    onDone={() => setStage('result')}
                  />
                )}
              </div>
              <div className="mt-4 flex justify-center">
                <Button
                  variant="outline"
                  className="h-11 rounded-full border-2 px-6 font-semibold"
                  onClick={() => setStage('result')}
                >
                  Davom etish
                </Button>
              </div>
            </motion.section>
          )}

          {stage === 'result' && episode && result && (
            <motion.section
              key="result"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35 }}
              className="text-center"
            >
              <div className="rounded-[2.5rem] bg-card p-7 shadow-xl sm:p-10">
                <div className="flex justify-center gap-2" aria-hidden="true">
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      initial={{ scale: 0, rotate: -30 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ delay: 0.15 + i * 0.14, type: 'spring', stiffness: 260, damping: 14 }}
                    >
                      <Star
                        className={`size-14 sm:size-16 ${
                          i < result.starsEarned ? 'fill-sun text-sun' : 'fill-muted text-muted'
                        }`}
                      />
                    </motion.span>
                  ))}
                </div>

                <h1 className="mt-5 text-balance text-3xl font-semibold text-ink sm:text-4xl">
                  {result.isFair ? 'Ajoyib tanlov!' : 'Rahmat, o‘ylab ko‘rdik!'}
                </h1>
                <p className="mx-auto mt-3 max-w-md text-pretty text-lg font-semibold leading-relaxed text-muted-foreground">
                  {result.isFair
                    ? `Sen halol yo‘lni tanlading: «${fairLabel}». Halol bo‘lish — eng katta yulduz.`
                    : `To‘g‘ri yo‘l: «${fairLabel}». Keyingi safar birga to‘g‘ri tanlaymiz!`}
                </p>
                <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-sun/40 px-4 py-2 text-base font-bold text-sun-foreground">
                  <Star className="size-5 fill-sun-foreground" aria-hidden="true" />
                  +{result.starsEarned} yulduzcha
                </p>

                <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                  <Button
                    className="h-13 rounded-full px-7 text-base font-semibold"
                    onClick={resetToPicker}
                    data-voice="yana oynash | qaytadan"
                  >
                    <RotateCcw className="size-5" aria-hidden="true" />
                    Yana o‘ynash
                  </Button>
                  <Button
                    variant="outline"
                    className="h-13 rounded-full border-2 px-6 text-base font-semibold"
                    render={<Link href="/play/game" />}
                  >
                    <Gamepad2 className="size-5 text-primary" aria-hidden="true" />
                    Mini o‘yin
                  </Button>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      <AnimatePresence>
        {stage === 'goodbye' && (
          <motion.div
            key="goodbye"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-primary/95 px-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="goodbye-title"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 220, damping: 18 }}
              className="w-full max-w-md rounded-[2.5rem] bg-card p-8 text-center shadow-2xl"
            >
              <span className="mx-auto flex size-20 items-center justify-center rounded-full bg-lilac text-primary">
                <Moon className="size-10" aria-hidden="true" />
              </span>
              <h2 id="goodbye-title" className="mt-5 text-3xl font-semibold text-ink">
                Bugun yetarli!
              </h2>
              <p className="mt-3 text-pretty text-lg font-semibold leading-relaxed text-muted-foreground">
                Ekran vaqti tugadi. Ertaga yana yangi sarguzasht kutib turadi.
              </p>
              <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-sun/40 px-4 py-2 text-base font-bold text-sun-foreground">
                <Star className="size-5 fill-sun-foreground" aria-hidden="true" />
                {stars} yulduzcha
              </p>
              <Button className="mt-7 h-13 w-full rounded-full text-base font-semibold" onClick={() => router.push('/')}>
                Xayr, ertaga ko‘rishguncha
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
