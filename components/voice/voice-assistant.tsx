'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { AlertCircle, AudioLines, Gamepad2, Loader2, Mic, ShieldAlert, SlidersHorizontal, Square, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useVoice } from './voice-provider'
import { VoicePanel } from './voice-panel'

export function VoiceAssistant() {
  const voice = useVoice()
  const pathname = usePathname()
  const onGamePage = pathname === '/play/game'
  const {
    status,
    speaking,
    panelOpen,
    setPanelOpen,
    setView,
    toggleListening,
    openMiniGames,
    stopSpeaking,
    dismissStatus,
    transcript,
    interim,
    reply,
    error,
    pending,
    resolvePending,
  } = voice

  const confirmButtonRef = useRef<HTMLButtonElement>(null)
  const restoreFocusRef = useRef<HTMLElement | null>(null)

  // Give the page's main region a stable target for the "skip to content" link.
  useEffect(() => {
    const main = document.querySelector('main')
    if (!main) return
    if (!main.id) main.id = 'hq-main'
    if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1')
  }, [pathname])

  useEffect(() => {
    if (!pending) {
      restoreFocusRef.current?.focus?.({ preventScroll: true })
      restoreFocusRef.current = null
      return
    }
    restoreFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const timer = setTimeout(() => confirmButtonRef.current?.focus({ preventScroll: true }), 40)
    return () => clearTimeout(timer)
  }, [pending])

  const statusText =
    status === 'listening' ? 'Tinglayapman…' : status === 'speaking' ? 'Gapirmoqda…' : status === 'thinking' ? 'Bajarilmoqda…' : 'Tayyor'

  const showBubble = !panelOpen && Boolean(transcript || interim || reply || error)
  const micLabel =
    status === 'listening'
      ? 'Tinglayapman. Tinglashni to‘xtatish uchun bosing.'
      : status === 'speaking'
        ? 'Yordamchi gapirmoqda. To‘xtatish uchun bosing.'
        : status === 'thinking'
          ? 'Buyruq bajarilmoqda.'
          : 'Ovozli yordamchi. Gapirish uchun bosing.'

  return (
    <>
      <a
        href="#hq-main"
        data-voice-skip
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[90] focus:rounded-full focus:bg-primary focus:px-5 focus:py-3 focus:text-sm focus:font-bold focus:text-primary-foreground focus:shadow-lg focus:outline-none focus:ring-3 focus:ring-ring/50"
      >
        Asosiy kontentga o‘tish
      </a>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {status === 'listening' ? 'Tinglayapman' : error ? `Xatolik: ${error}` : reply}
      </div>

      {showBubble && (
        <div
          data-voice-ui
          className="hq-voice-in fixed bottom-36 right-4 z-[61] w-[min(21rem,calc(100vw-2rem))] rounded-[1.5rem] border border-border bg-card p-4 shadow-[0_30px_70px_-40px_var(--color-ink)] sm:bottom-40 sm:right-6"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-primary">
              <span
                className={cn(
                  'size-2 rounded-full',
                  status === 'listening'
                    ? 'bg-destructive animate-pulse'
                    : status === 'speaking'
                      ? 'bg-primary animate-pulse'
                      : status === 'thinking'
                        ? 'bg-sun-foreground'
                        : 'bg-mint',
                )}
                aria-hidden="true"
              />
              {statusText}
            </p>
            <button
              type="button"
              onClick={dismissStatus}
              className="-m-1.5 flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label="Bildirishnomani yopish"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>

          {(interim || transcript) && (
            <p className="mt-2 flex items-start gap-2 text-sm font-semibold text-ink">
              <Mic className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className={cn(interim && !transcript && 'italic text-muted-foreground')}>
                {interim || `«${transcript}»`}
              </span>
            </p>
          )}

          {speaking && (
            <div className="mt-2.5 flex h-4 items-end gap-1" aria-hidden="true">
              {[0, 1, 2, 3].map((bar) => (
                <span key={bar} className="hq-voice-bar h-4 w-1 rounded-full bg-primary" />
              ))}
            </div>
          )}

          {reply && reply !== error && (
            <p className="mt-2 text-sm font-semibold leading-relaxed text-foreground/85">{reply}</p>
          )}

          {error && (
            <p role="alert" className="mt-2 flex items-start gap-2 rounded-xl bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}

          {speaking && (
            <button
              type="button"
              onClick={stopSpeaking}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-bold text-foreground transition-colors hover:border-primary/50 hover:text-primary"
            >
              <Square className="size-3" aria-hidden="true" />
              Gapirishni to‘xtatish
            </button>
          )}
        </div>
      )}

      <div data-voice-ui className="fixed bottom-5 right-4 z-[62] flex flex-col items-center gap-2.5 sm:bottom-6 sm:right-6">
        <div className="flex items-center gap-2">
          {!onGamePage && (
            <button
              type="button"
              onClick={() => openMiniGames({ listen: true })}
              aria-label="Mini o‘yinlarni ovoz bilan boshlash"
              aria-keyshortcuts="Alt+G"
              title="Ovozli mini o‘yinlar (Alt+G)"
              className="flex h-10 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-xs font-bold text-foreground/80 shadow-[0_12px_30px_-14px_var(--color-ink)] transition-colors outline-none hover:border-primary/40 hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <Gamepad2 className="size-4 text-primary" aria-hidden="true" />
              <span>O‘yin</span>
              <Mic className="size-3.5 text-primary" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (panelOpen && voice.view === 'settings') {
                setPanelOpen(false)
                return
              }
              setView('settings')
              setPanelOpen(true)
            }}
            className="flex size-10 items-center justify-center rounded-full border border-border bg-card text-foreground/70 shadow-[0_12px_30px_-14px_var(--color-ink)] transition-colors hover:border-primary/40 hover:text-primary"
            aria-label="Ovozli yordamchi sozlamalari"
            title="Ovozli yordamchi sozlamalari"
          >
            <SlidersHorizontal className="size-4" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={toggleListening}
          aria-label={micLabel}
          aria-pressed={status === 'listening'}
          title={micLabel}
          className={cn(
            'relative flex size-16 items-center justify-center rounded-full text-primary-foreground shadow-[0_20px_45px_-15px_var(--color-primary)] transition-transform duration-200 outline-none hover:scale-105 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-95',
            status === 'listening' ? 'bg-destructive' : 'bg-primary',
          )}
        >
          {status === 'listening' && (
            <>
              <span aria-hidden="true" className="hq-voice-ping pointer-events-none absolute inset-0 rounded-full border-2 border-primary/50" />
              <span aria-hidden="true" className="hq-voice-ping hq-voice-ping-delay pointer-events-none absolute inset-0 rounded-full border-2 border-primary/40" />
            </>
          )}
          {status === 'listening' ? (
            <Square className="size-6" aria-hidden="true" />
          ) : status === 'speaking' ? (
            <AudioLines className="size-7" aria-hidden="true" />
          ) : (
            <Mic className="size-7" aria-hidden="true" />
          )}
          {status === 'thinking' && (
            <span className="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full bg-card shadow-md" aria-hidden="true">
              <Loader2 className="size-4 animate-spin text-primary" />
            </span>
          )}
        </button>
      </div>

      <VoicePanel />

      {pending && (
        <div
          data-voice-ui
          role="dialog"
          aria-modal="true"
          aria-labelledby="hq-voice-confirm-title"
          aria-describedby="hq-voice-confirm-desc"
          className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/45 p-4 backdrop-blur-sm sm:items-center"
          onClick={(event) => {
            if (event.target === event.currentTarget) resolvePending(false)
          }}
        >
          <div className="hq-voice-in w-full max-w-sm rounded-[2rem] border border-border bg-card p-6 shadow-2xl">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-coral/25 text-coral-foreground">
              <ShieldAlert className="size-6" aria-hidden="true" />
            </span>
            <h2 id="hq-voice-confirm-title" className="mt-4 font-display text-xl font-semibold text-ink">
              {pending.title}
            </h2>
            <p id="hq-voice-confirm-desc" className="mt-2 text-sm font-semibold leading-relaxed text-muted-foreground">
              {pending.description}
            </p>
            <p className="mt-3 rounded-2xl bg-lilac px-4 py-2.5 text-sm font-bold text-primary">
              Ovoz bilan: «Ha» yoki «Yo‘q» deb ayting.
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <Button
                ref={confirmButtonRef}
                type="button"
                className="h-12 w-full rounded-full text-base font-bold"
                onClick={() => resolvePending(true)}
              >
                {pending.confirmLabel}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-12 w-full rounded-full border-2 text-base font-semibold"
                onClick={() => resolvePending(false)}
              >
                {pending.cancelLabel}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
