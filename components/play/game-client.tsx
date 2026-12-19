'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  Candy,
  Check,
  Eraser,
  Gamepad2,
  Hand,
  HandHeart,
  HeartHandshake,
  Hourglass,
  ListOrdered,
  MessagesSquare,
  Play,
  RotateCcw,
  Star,
  X,
} from 'lucide-react'
import { KidAvatar } from '@/components/kid-avatar'
import { Button } from '@/components/ui/button'
import type { ChildProfile } from '@/lib/types'

type GameKey = 'fair-sort' | 'queue-order'
type Screen = 'menu' | 'fair-sort' | 'queue-order' | 'done'

const SCENARIOS = [
  { icon: Hand, text: 'Bola o‘yinchoqni navbatsiz tortib oldi', fair: false, why: 'Navbatni hurmat qilish — adolat.' },
  { icon: Candy, text: 'Ikki bola konfetni teng bo‘lishdi', fair: true, why: 'Teng bo‘lishish — adolat.' },
  { icon: HeartHandshake, text: 'Katta bola kichkintoyga o‘z o‘rnini berdi', fair: true, why: 'Yordam berish — adolat.' },
  { icon: Eraser, text: 'Bola boshqaning rasm daftarini yashirib qo‘ydi', fair: false, why: 'Birovning narsasiga tegish — noadolat.' },
  { icon: MessagesSquare, text: 'Bolalar navbat bilan gapirishdi', fair: true, why: 'Har kimning gapi eshitiladi — adolat.' },
  { icon: X, text: 'Bola o‘z xatosini boshqasiga aytdi', fair: false, why: 'Xatoni tan olish — halollik.' },
]

const QUEUE_STEPS = [
  { icon: ListOrdered, text: 'Navbatning oxiriga tur' },
  { icon: Hourglass, text: 'Sabr bilan kuting' },
  { icon: Play, text: 'Navbatingizda o‘ynang' },
  { icon: HandHeart, text: 'Keyingi bolaga joy bering' },
]

function shuffle<T>(items: T[]) {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function GameClient({ child, demo }: { child: ChildProfile; demo: boolean }) {
  const [screen, setScreen] = useState<Screen>('menu')
  const [index, setIndex] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [feedback, setFeedback] = useState<{ ok: boolean; why: string } | null>(null)
  const [placed, setPlaced] = useState<number[]>([])
  const [mistakes, setMistakes] = useState(0)
  const [shake, setShake] = useState<number | null>(null)
  const [lastScore, setLastScore] = useState<{ game: GameKey; score: number; max: number } | null>(null)
  const [saving, setSaving] = useState(false)

  const shuffledSteps = useMemo(() => shuffle(QUEUE_STEPS.map((step, i) => ({ ...step, order: i }))), [screen === 'queue-order'])

  async function saveScore(game: GameKey, score: number, max: number) {
    setSaving(true)
    setLastScore({ game, score, max })
    setScreen('done')
    try {
      await fetch('/api/game-scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ game_key: game, score, max_score: max, child_id: child.id, demo }),
      })
    } catch {
      // Natija ekranda baribir ko‘rsatiladi; keyingi urinishda qayta saqlanadi.
    } finally {
      setSaving(false)
    }
  }

  function startGame(game: GameKey) {
    setIndex(0)
    setCorrect(0)
    setFeedback(null)
    setPlaced([])
    setMistakes(0)
    setLastScore(null)
    setScreen(game)
  }

  function answerFair(fair: boolean) {
    if (feedback) return
    const scenario = SCENARIOS[index]
    const ok = scenario.fair === fair
    setFeedback({ ok, why: scenario.why })
    if (ok) setCorrect((c) => c + 1)
  }

  function nextScenario() {
    if (index + 1 >= SCENARIOS.length) {
      const finalScore = correct
      void saveScore('fair-sort', finalScore, SCENARIOS.length)
      return
    }
    setIndex((i) => i + 1)
    setFeedback(null)
  }

  function pickStep(order: number) {
    if (placed.includes(order)) return
    const expected = placed.length
    if (order === expected) {
      const next = [...placed, order]
      setPlaced(next)
      if (next.length === QUEUE_STEPS.length) {
        const score = Math.max(1, QUEUE_STEPS.length - mistakes)
        void saveScore('queue-order', score, QUEUE_STEPS.length)
      }
    } else {
      setMistakes((m) => m + 1)
      setShake(order)
      setTimeout(() => setShake(null), 500)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-sun/25 via-background to-lilac/60">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-2.5">
            <Link
              href="/play"
              className="flex size-10 items-center justify-center rounded-full bg-card text-foreground shadow-sm"
              aria-label="Bola rejimiga qaytish"
            >
              <ArrowLeft className="size-5" aria-hidden="true" />
            </Link>
            <KidAvatar avatarId={child.avatar_id} size="sm" />
            <div className="leading-tight">
              <p className="text-sm font-bold text-ink">{child.nickname}</p>
              <p className="text-xs font-semibold text-muted-foreground">Mini o‘yinlar</p>
            </div>
          </div>
          <span className="flex items-center gap-1.5 rounded-full bg-sun/40 px-3 py-1.5 text-sm font-bold text-sun-foreground">
            <Star className="size-4 fill-sun-foreground" aria-hidden="true" />
            {child.stars_count}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8">
        <AnimatePresence mode="wait">
          {screen === 'menu' && (
            <motion.section
              key="menu"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3 }}
            >
              <h1 className="text-center text-3xl font-semibold text-ink sm:text-4xl">Qaysi o‘yinni o‘ynaymiz?</h1>
              <p className="mt-2 text-center text-base font-semibold text-muted-foreground">
                Ikkita o‘yin — ikkita muhim saboq
              </p>

              <div className="mt-8 grid gap-5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => startGame('fair-sort')}
                  className="group rounded-[2rem] bg-card p-7 text-left shadow-[0_24px_60px_-40px_var(--color-ink)] transition-all hover:-translate-y-1"
                >
                  <span className="flex size-16 items-center justify-center rounded-2xl bg-mint/40 text-mint-foreground">
                    <HeartHandshake className="size-8" aria-hidden="true" />
                  </span>
                  <h2 className="mt-5 text-2xl font-semibold text-ink">Adolatli yoki noadolat?</h2>
                  <p className="mt-2 text-base font-semibold leading-relaxed text-muted-foreground">
                    6 ta holatni ko‘r va qaysi biri adolatli ekanini top.
                  </p>
                  <span className="mt-5 inline-flex items-center gap-2 text-base font-bold text-primary">
                    <Gamepad2 className="size-5" aria-hidden="true" />
                    O‘ynash
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => startGame('queue-order')}
                  className="group rounded-[2rem] bg-card p-7 text-left shadow-[0_24px_60px_-40px_var(--color-ink)] transition-all hover:-translate-y-1"
                >
                  <span className="flex size-16 items-center justify-center rounded-2xl bg-sun/40 text-sun-foreground">
                    <ListOrdered className="size-8" aria-hidden="true" />
                  </span>
                  <h2 className="mt-5 text-2xl font-semibold text-ink">Navbatni to‘g‘ri tartibla</h2>
                  <p className="mt-2 text-base font-semibold leading-relaxed text-muted-foreground">
                    4 ta qadamni to‘g‘ri tartibda joylashtir.
                  </p>
                  <span className="mt-5 inline-flex items-center gap-2 text-base font-bold text-primary">
                    <Gamepad2 className="size-5" aria-hidden="true" />
                    O‘ynash
                  </span>
                </button>
              </div>
            </motion.section>
          )}

          {screen === 'fair-sort' && (
            <motion.section
              key={`fair-${index}`}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.25 }}
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold uppercase tracking-wide text-primary">Adolatli yoki noadolat?</p>
                <p className="text-sm font-bold text-muted-foreground">
                  {index + 1} / {SCENARIOS.length}
                </p>
              </div>
              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-card">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${((index + (feedback ? 1 : 0)) / SCENARIOS.length) * 100}%` }}
                />
              </div>

              <div className="mt-6 rounded-[2.5rem] bg-card p-7 text-center shadow-xl sm:p-10">
                <span className="mx-auto flex size-20 items-center justify-center rounded-3xl bg-lilac text-primary">
                  {(() => {
                    const Icon = SCENARIOS[index].icon
                    return <Icon className="size-10" aria-hidden="true" />
                  })()}
                </span>
                <h2 className="mt-6 text-balance text-2xl font-semibold leading-snug text-ink sm:text-3xl">
                  {SCENARIOS[index].text}
                </h2>

                {!feedback ? (
                  <div className="mt-8 grid gap-4 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => answerFair(true)}
                      className="flex min-h-24 items-center justify-center gap-3 rounded-[2rem] bg-mint px-6 py-5 text-xl font-bold text-mint-foreground shadow-[0_8px_0_0_oklch(0.68_0.14_160)] transition-all active:translate-y-1 active:shadow-[0_4px_0_0_oklch(0.68_0.14_160)]"
                    >
                      <Check className="size-7" aria-hidden="true" />
                      Adolatli
                    </button>
                    <button
                      type="button"
                      onClick={() => answerFair(false)}
                      className="flex min-h-24 items-center justify-center gap-3 rounded-[2rem] bg-coral px-6 py-5 text-xl font-bold text-coral-foreground shadow-[0_8px_0_0_oklch(0.66_0.14_30)] transition-all active:translate-y-1 active:shadow-[0_4px_0_0_oklch(0.66_0.14_30)]"
                    >
                      <X className="size-7" aria-hidden="true" />
                      Noadolat
                    </button>
                  </div>
                ) : (
                  <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} className="mt-8">
                    <p
                      className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-lg font-bold ${
                        feedback.ok ? 'bg-mint/40 text-mint-foreground' : 'bg-coral/20 text-coral-foreground'
                      }`}
                    >
                      {feedback.ok ? <Check className="size-5" aria-hidden="true" /> : <X className="size-5" aria-hidden="true" />}
                      {feedback.ok ? 'To‘g‘ri!' : 'Yana bir bor o‘ylab ko‘r'}
                    </p>
                    <p className="mt-3 text-base font-semibold text-muted-foreground">{feedback.why}</p>
                    <Button className="mt-6 h-13 rounded-full px-8 text-base font-semibold" onClick={nextScenario}>
                      {index + 1 >= SCENARIOS.length ? 'Natijani ko‘rish' : 'Keyingisi'}
                    </Button>
                  </motion.div>
                )}
              </div>
            </motion.section>
          )}

          {screen === 'queue-order' && (
            <motion.section
              key="queue"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3 }}
            >
              <p className="text-sm font-bold uppercase tracking-wide text-primary">Navbatni to‘g‘ri tartibla</p>
              <h1 className="mt-2 text-2xl font-semibold text-ink sm:text-3xl">Navbatda turish qadamlari</h1>
              <p className="mt-2 text-base font-semibold text-muted-foreground">
                Qadamlarni to‘g‘ri tartibda bosib chiq
              </p>

              <div className="mt-6 flex flex-col gap-3">
                {QUEUE_STEPS.map((_, slot) => {
                  const placedOrder = placed[slot]
                  const step = placedOrder !== undefined ? QUEUE_STEPS[placedOrder] : null
                  return (
                    <div
                      key={slot}
                      className={`flex min-h-16 items-center gap-3 rounded-2xl border-2 border-dashed px-4 py-3 ${
                        step ? 'border-primary/40 bg-card' : 'border-border bg-card/50'
                      }`}
                    >
                      <span
                        className={`flex size-9 shrink-0 items-center justify-center rounded-full font-display text-lg font-semibold ${
                          step ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {slot + 1}
                      </span>
                      {step ? (
                        <span className="flex items-center gap-2 text-base font-bold text-ink">
                          <step.icon className="size-5 text-primary" aria-hidden="true" />
                          {step.text}
                        </span>
                      ) : (
                        <span className="text-sm font-semibold text-muted-foreground">Bo‘sh joy</span>
                      )}
                    </div>
                  )
                })}
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {shuffledSteps.map((step) => {
                  const isPlaced = placed.includes(step.order)
                  return (
                    <motion.button
                      key={step.order}
                      type="button"
                      disabled={isPlaced}
                      onClick={() => pickStep(step.order)}
                      animate={shake === step.order ? { x: [0, -8, 8, -6, 6, 0] } : { x: 0 }}
                      transition={{ duration: 0.4 }}
                      className={`flex min-h-20 items-center gap-3 rounded-[1.5rem] px-5 py-4 text-left text-base font-bold transition-all ${
                        isPlaced
                          ? 'cursor-default bg-muted text-muted-foreground opacity-50'
                          : 'bg-card text-ink shadow-[0_8px_0_0_var(--color-border)] hover:-translate-y-0.5 active:translate-y-1 active:shadow-none'
                      }`}
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-lilac text-primary">
                        <step.icon className="size-5" aria-hidden="true" />
                      </span>
                      {step.text}
                    </motion.button>
                  )
                })}
              </div>

              {mistakes > 0 && (
                <p className="mt-4 text-center text-sm font-semibold text-coral-foreground">
                  Xatolar: {mistakes}. Esda tut: avval navbatga turiladi.
                </p>
              )}
            </motion.section>
          )}

          {screen === 'done' && lastScore && (
            <motion.section
              key="done"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="text-center"
            >
              <div className="rounded-[2.5rem] bg-card p-8 shadow-xl sm:p-10">
                <div className="flex justify-center gap-2" aria-hidden="true">
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.1 + i * 0.12, type: 'spring', stiffness: 260, damping: 14 }}
                    >
                      <Star
                        className={`size-14 ${
                          i < Math.ceil((lastScore.score / lastScore.max) * 3) ? 'fill-sun text-sun' : 'fill-muted text-muted'
                        }`}
                      />
                    </motion.span>
                  ))}
                </div>
                <h1 className="mt-5 text-3xl font-semibold text-ink">O‘yin tugadi!</h1>
                <p className="mt-3 text-lg font-semibold text-muted-foreground">
                  Natija: <span className="font-bold text-ink">{lastScore.score}</span> / {lastScore.max}
                </p>
                <p className="mt-2 text-base font-semibold text-muted-foreground">
                  {lastScore.game === 'fair-sort'
                    ? 'Adolatni ajratish — katta mahorat!'
                    : 'Navbat qoidalarini mukammal o‘zlashtirding!'}
                </p>
                {saving && <p className="mt-2 text-xs font-semibold text-muted-foreground">Saqlanmoqda...</p>}

                <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                  <Button className="h-13 rounded-full px-7 text-base font-semibold" onClick={() => startGame(lastScore.game)}>
                    <RotateCcw className="size-5" aria-hidden="true" />
                    Yana o‘ynash
                  </Button>
                  <Button
                    variant="outline"
                    className="h-13 rounded-full border-2 px-6 text-base font-semibold"
                    onClick={() => setScreen('menu')}
                  >
                    Boshqa o‘yin
                  </Button>
                  <Button
                    variant="ghost"
                    className="h-13 rounded-full px-6 text-base font-semibold"
                    render={<Link href="/play" />}
                  >
                    Epizodlarga qaytish
                  </Button>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>
    </div>
  )
}
