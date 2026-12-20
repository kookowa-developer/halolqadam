'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { useRouter } from 'next/navigation'
import { Maximize2, Pause, PictureInPicture2, Play, Volume2, VolumeX, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export type FocusVideoMode = 'hidden' | 'large' | 'pip'
type Corner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
type Rect = { x: number; y: number; width: number; height: number }

const VIDEO_SRC = '/videos/intro.mp4'
const POSTER_SRC = '/videos/intro-poster.jpg'

const MORPH_MS = 420
const MORPH_TRANSITION = `transform ${MORPH_MS}ms cubic-bezier(0.22, 1, 0.36, 1), width ${MORPH_MS}ms cubic-bezier(0.22, 1, 0.36, 1), height ${MORPH_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

type FocusVideoContextValue = {
  mode: FocusVideoMode
  registerSlot: (el: HTMLDivElement | null) => void
  open: () => void
}

const FocusVideoContext = createContext<FocusVideoContextValue | null>(null)

export function useFocusVideo() {
  const context = useContext(FocusVideoContext)
  if (!context) throw new Error('useFocusVideo must be used inside FocusVideoProvider')
  return context
}

let safeAreaProbe: HTMLDivElement | null = null

function readSafeArea() {
  if (typeof window === 'undefined') return { top: 0, right: 0, bottom: 0, left: 0 }
  if (!safeAreaProbe || !safeAreaProbe.isConnected) {
    safeAreaProbe = document.createElement('div')
    safeAreaProbe.setAttribute('aria-hidden', 'true')
    safeAreaProbe.style.cssText =
      'position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);'
    document.body.appendChild(safeAreaProbe)
  }
  const styles = getComputedStyle(safeAreaProbe)
  return {
    top: Number.parseFloat(styles.paddingTop) || 0,
    right: Number.parseFloat(styles.paddingRight) || 0,
    bottom: Number.parseFloat(styles.paddingBottom) || 0,
    left: Number.parseFloat(styles.paddingLeft) || 0,
  }
}

function getPipSize(viewportWidth: number) {
  const width =
    viewportWidth < 640 ? Math.min(184, Math.max(148, viewportWidth * 0.46)) : Math.min(304, Math.round(viewportWidth * 0.34))
  return { width, height: Math.round((width * 9) / 16) }
}

function getCornerRect(corner: Corner, viewportWidth: number, viewportHeight: number): Rect {
  const size = getPipSize(viewportWidth)
  const safe = readSafeArea()
  const gap = 12
  const minX = gap + safe.left
  const maxX = Math.max(minX, viewportWidth - size.width - gap - safe.right)
  const minY = (viewportWidth < 768 ? 112 : 84) + safe.top
  const maxY = Math.max(minY, viewportHeight - size.height - gap - safe.bottom)
  return {
    x: corner.endsWith('left') ? minX : maxX,
    y: corner.startsWith('top') ? minY : maxY,
    width: size.width,
    height: size.height,
  }
}

function nearestCorner(rect: Rect, viewportWidth: number, viewportHeight: number): Corner {
  const left = rect.x + rect.width / 2 < viewportWidth / 2
  const top = rect.y + rect.height / 2 < viewportHeight / 2
  return `${top ? 'top' : 'bottom'}-${left ? 'left' : 'right'}` as Corner
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const total = Math.floor(seconds)
  const minutes = Math.floor(total / 60)
  const rest = total % 60
  return `${minutes}:${rest.toString().padStart(2, '0')}`
}

export function FocusVideoProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const [mode, setMode] = useState<FocusVideoMode>('large')
  const [corner, setCorner] = useState<Corner>('top-right')
  const [slotEl, setSlotEl] = useState<HTMLDivElement | null>(null)
  const [playing, setPlaying] = useState(false)
  const [ended, setEnded] = useState(false)
  const [muted, setMuted] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [pendingExpand, setPendingExpand] = useState(false)
  const [announcement, setAnnouncement] = useState('')

  const wrapperRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const startedRef = useRef(false)
  const autoPlayRef = useRef(false)
  const pipRectRef = useRef<Rect>({ x: 0, y: 0, width: 0, height: 0 })
  const dragRef = useRef<{
    pointerId: number
    startX: number
    startY: number
    originX: number
    originY: number
    moved: boolean
  } | null>(null)
  const prevModeRef = useRef<FocusVideoMode>('large')
  const morphUntilRef = useRef(0)
  const morphTimerRef = useRef<number | undefined>(undefined)

  const registerSlot = useCallback((el: HTMLDivElement | null) => setSlotEl(el), [])

  const open = useCallback(() => {
    autoPlayRef.current = true
    setMode('large')
    setAnnouncement('Video katta ekranda ochildi')
  }, [])

  // Keep the video running in the floating window when the user leaves the home screen.
  useEffect(() => {
    if (slotEl) return
    if (mode === 'large' && startedRef.current) {
      setMode('pip')
      setAnnouncement('Video kichik oynada davom etmoqda')
    }
  }, [slotEl, mode])

  // Return from the floating window to the hero slot once the home screen is mounted again.
  useEffect(() => {
    if (!slotEl || !pendingExpand) return
    setPendingExpand(false)
    setMode('large')
    setAnnouncement('Video katta ekranga qaytdi')
  }, [slotEl, pendingExpand])

  // Position + morph controller: large mode follows the hero slot, PiP mode snaps to a corner.
  useIsoLayoutEffect(() => {
    const el = wrapperRef.current
    const previous = prevModeRef.current
    prevModeRef.current = mode
    window.clearTimeout(morphTimerRef.current)
    morphUntilRef.current = 0
    if (!el) return

    if (mode === 'large' && slotEl) {
      const rect = slotEl.getBoundingClientRect()
      if (previous === 'pip') {
        morphUntilRef.current = performance.now() + MORPH_MS + 40
        el.style.transition = MORPH_TRANSITION
        morphTimerRef.current = window.setTimeout(() => {
          morphUntilRef.current = 0
          el.style.transition = 'none'
        }, MORPH_MS + 40)
      } else {
        el.style.transition = 'none'
      }
      el.style.transform = `translate3d(${rect.left}px, ${rect.top}px, 0)`
      el.style.width = `${rect.width}px`
      el.style.height = `${rect.height}px`
    } else if (mode === 'pip') {
      const target = getCornerRect(corner, window.innerWidth, window.innerHeight)
      pipRectRef.current = target
      el.style.transition = MORPH_TRANSITION
      el.style.transform = `translate3d(${target.x}px, ${target.y}px, 0)`
      el.style.width = `${target.width}px`
      el.style.height = `${target.height}px`
    }
  }, [mode, slotEl, corner])

  // Large mode: track the hero slot every frame so the fixed player stays glued to it.
  useEffect(() => {
    if (mode !== 'large' || !slotEl) return
    const el = wrapperRef.current
    if (!el) return
    let frame = 0
    let lastKey = ''

    const apply = () => {
      if (performance.now() < morphUntilRef.current) return
      const rect = slotEl.getBoundingClientRect()
      const key = `${rect.left.toFixed(2)}|${rect.top.toFixed(2)}|${rect.width.toFixed(2)}|${rect.height.toFixed(2)}`
      if (key === lastKey) return
      lastKey = key
      el.style.transform = `translate3d(${rect.left}px, ${rect.top}px, 0)`
      el.style.width = `${rect.width}px`
      el.style.height = `${rect.height}px`
    }

    apply()
    const tick = () => {
      apply()
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [mode, slotEl])

  // PiP mode: keep the window tucked into its corner when the viewport changes.
  useEffect(() => {
    if (mode !== 'pip') return
    const update = () => {
      const el = wrapperRef.current
      if (!el || dragRef.current) return
      const target = getCornerRect(corner, window.innerWidth, window.innerHeight)
      pipRectRef.current = target
      el.style.transition = MORPH_TRANSITION
      el.style.transform = `translate3d(${target.x}px, ${target.y}px, 0)`
      el.style.width = `${target.width}px`
      el.style.height = `${target.height}px`
    }
    window.addEventListener('resize', update)
    window.addEventListener('orientationchange', update)
    window.visualViewport?.addEventListener('resize', update)
    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('orientationchange', update)
      window.visualViewport?.removeEventListener('resize', update)
    }
  }, [mode, corner])

  useEffect(() => {
    if (mode !== 'large' || !autoPlayRef.current) return
    autoPlayRef.current = false
    void videoRef.current?.play().catch(() => {})
  }, [mode])

  // The <video> element is server-rendered, so metadata can arrive before hydration.
  // Read the live media state once mounted and keep listening for late metadata events.
  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    const sync = () => {
      if (Number.isFinite(video.duration) && video.duration > 0) setDuration(video.duration)
      setTime(video.currentTime)
      setMuted(video.muted)
      setPlaying(!video.paused)
    }
    sync()
    video.addEventListener('loadedmetadata', sync)
    video.addEventListener('durationchange', sync)
    return () => {
      video.removeEventListener('loadedmetadata', sync)
      video.removeEventListener('durationchange', sync)
    }
  }, [mode])

  useEffect(() => {
    return () => window.clearTimeout(morphTimerRef.current)
  }, [])

  const togglePlay = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    if (video.paused || video.ended) {
      if (video.ended) video.currentTime = 0
      void video.play().catch(() => {})
    } else {
      video.pause()
    }
  }, [])

  const toggleMute = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    video.muted = !video.muted
    setMuted(video.muted)
  }, [])

  const enterPip = useCallback(() => {
    const video = videoRef.current
    if (video && (video.paused || video.ended)) {
      if (video.ended) video.currentTime = 0
      void video.play().catch(() => {})
    }
    setMode('pip')
    setAnnouncement('Video kichik oynaga o‘tdi. Oynani burchakka sudrab joylashtirish mumkin.')
  }, [])

  const expand = useCallback(() => {
    if (!slotEl) {
      setPendingExpand(true)
      router.push('/')
      return
    }
    setMode('large')
    setAnnouncement('Video katta ekranga qaytdi')
  }, [slotEl, router])

  const close = useCallback(() => {
    videoRef.current?.pause()
    startedRef.current = false
    autoPlayRef.current = false
    setPendingExpand(false)
    setPlaying(false)
    setEnded(false)
    setMode('hidden')
    setAnnouncement('Video yopildi')
  }, [])

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (mode !== 'pip') return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    if ((event.target as HTMLElement).closest('[data-pip-control]')) return
    const el = wrapperRef.current
    if (!el) return
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: pipRectRef.current.x,
      originY: pipRectRef.current.y,
      moved: false,
    }
    try {
      el.setPointerCapture(event.pointerId)
    } catch {
      // Pointer capture is best-effort; dragging still works through bubbling events.
    }
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    const el = wrapperRef.current
    if (!el) return
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 6) return
      drag.moved = true
      setDragging(true)
      el.style.transition = 'none'
    }
    const rect = pipRectRef.current
    const safe = readSafeArea()
    const margin = 4
    const minX = margin + safe.left
    const maxX = Math.max(minX, window.innerWidth - rect.width - margin - safe.right)
    const minY = margin + safe.top
    const maxY = Math.max(minY, window.innerHeight - rect.height - margin - safe.bottom)
    const x = Math.min(Math.max(minX, drag.originX + dx), maxX)
    const y = Math.min(Math.max(minY, drag.originY + dy), maxY)
    pipRectRef.current = { ...rect, x, y }
    el.style.transform = `translate3d(${x}px, ${y}px, 0)`
  }

  const finishDrag = (event: ReactPointerEvent<HTMLDivElement>, cancelled = false) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    dragRef.current = null
    const el = wrapperRef.current
    try {
      el?.releasePointerCapture(event.pointerId)
    } catch {
      // Ignore already-released pointers.
    }
    if (!el) return
    if (!drag.moved) {
      if (!cancelled) expand()
      return
    }
    setDragging(false)
    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight
    const snapped = nearestCorner(pipRectRef.current, viewportWidth, viewportHeight)
    const target = getCornerRect(snapped, viewportWidth, viewportHeight)
    pipRectRef.current = target
    el.style.transition = MORPH_TRANSITION
    el.style.transform = `translate3d(${target.x}px, ${target.y}px, 0)`
    el.style.width = `${target.width}px`
    el.style.height = `${target.height}px`
    if (snapped !== corner) setCorner(snapped)
  }

  const progress = duration > 0 ? Math.min(100, (time / duration) * 100) : 0
  // Keep the player mounted while navigating so playback survives the route change;
  // it only hides briefly until the hero slot (or the auto-PiP transition) takes over.
  const waitingForSlot = mode === 'large' && slotEl === null

  const contextValue = useMemo<FocusVideoContextValue>(
    () => ({ mode, registerSlot, open }),
    [mode, registerSlot, open],
  )

  return (
    <FocusVideoContext.Provider value={contextValue}>
      {children}

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {mode !== 'hidden' && (
        <div
          ref={wrapperRef}
          data-focus-video
          role={mode === 'pip' ? 'region' : 'group'}
          aria-label={mode === 'pip' ? 'Kichik oynadagi video' : 'HalolQadam tanishtiruv videosi'}
          aria-hidden={waitingForSlot || undefined}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(event) => finishDrag(event)}
          onPointerCancel={(event) => finishDrag(event, true)}
          onContextMenu={mode === 'pip' ? (event) => event.preventDefault() : undefined}
          className={cn(
            'fixed left-0 top-0 overflow-hidden rounded-[1.5rem] border-[5px] border-ink bg-ink will-change-transform [-webkit-touch-callout:none]',
            mode === 'large'
              ? 'z-10 shadow-[0_30px_80px_-40px_var(--color-ink)]'
              : 'z-[58] shadow-[0_26px_60px_-22px_var(--color-ink)]',
            mode === 'pip' && 'touch-none select-none',
            mode === 'pip' && (dragging ? 'cursor-grabbing ring-2 ring-primary/60' : 'cursor-grab'),
            waitingForSlot && 'pointer-events-none invisible',
          )}
        >
          <video
            ref={videoRef}
            src={VIDEO_SRC}
            poster={POSTER_SRC}
            playsInline
            preload="metadata"
            disablePictureInPicture
            controlsList="nodownload noplaybackrate"
            className="h-full w-full rounded-[1.1rem] bg-ink object-cover"
            onClick={mode === 'large' ? togglePlay : undefined}
            onPlay={() => {
              startedRef.current = true
              setPlaying(true)
              setEnded(false)
            }}
            onPause={() => setPlaying(false)}
            onEnded={() => {
              setPlaying(false)
              setEnded(true)
            }}
            onTimeUpdate={(event) => {
              const video = event.currentTarget
              setTime(video.currentTime)
              if (Number.isFinite(video.duration) && video.duration > 0) {
                setDuration((current) => (current === video.duration ? current : video.duration))
              }
            }}
            onDurationChange={(event) => setDuration(event.currentTarget.duration || 0)}
            onLoadedMetadata={(event) => setMuted(event.currentTarget.muted)}
          />

          {mode === 'large' && (
            <>
              <span className="pointer-events-none absolute left-3 top-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-ink/65 px-3 py-1.5 text-[11px] font-bold text-background backdrop-blur-md sm:left-4 sm:top-4 sm:text-xs">
                Tanishtiruv videosi
              </span>

              <button
                type="button"
                data-video-control
                onClick={enterPip}
                aria-label="Kichik ekranda ko‘rish"
                title="Kichik ekranda ko‘rish"
                className="absolute right-2.5 top-1/2 z-20 inline-flex -translate-y-1/2 items-center gap-1.5 rounded-full border border-background/15 bg-ink/75 px-2 py-2 text-[11px] font-bold leading-tight text-background shadow-lg backdrop-blur-md transition-colors outline-none hover:bg-ink focus-visible:ring-3 focus-visible:ring-background/70 sm:right-4 sm:gap-2 sm:px-3.5 sm:py-2.5 sm:text-xs sm:leading-normal"
              >
                <PictureInPicture2 className="size-3.5 shrink-0 text-sun sm:size-4" aria-hidden="true" />
                <span className="max-w-[4.75rem] sm:max-w-none sm:whitespace-nowrap">Kichik ekranda ko‘rish</span>
              </button>

              {!playing && (
                <button
                  type="button"
                  data-video-control
                  onClick={togglePlay}
                  aria-label={ended ? 'Videoni qaytadan ijro etish' : 'Videoni ijro etish'}
                  className="absolute left-1/2 top-1/2 z-10 flex size-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-card text-primary shadow-xl transition-transform outline-none hover:scale-105 focus-visible:ring-3 focus-visible:ring-background/70 active:scale-95 sm:size-20"
                >
                  <Play className="size-6 translate-x-0.5 fill-current sm:size-8" aria-hidden="true" />
                </button>
              )}

              <div className="absolute inset-x-0 bottom-0 z-20 flex items-center gap-2.5 bg-gradient-to-t from-ink/90 via-ink/45 to-transparent px-3 pb-2.5 pt-10 sm:gap-3 sm:px-4 sm:pb-3.5">
                <button
                  type="button"
                  data-video-control
                  onClick={togglePlay}
                  aria-label={playing ? 'Pauza' : 'Ijro etish'}
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-card text-primary shadow-md transition-transform outline-none hover:scale-105 focus-visible:ring-3 focus-visible:ring-background/70 active:scale-95 sm:size-10"
                >
                  {playing ? (
                    <Pause className="size-4 fill-current" aria-hidden="true" />
                  ) : (
                    <Play className="size-4 translate-x-px fill-current" aria-hidden="true" />
                  )}
                </button>

                <input
                  type="range"
                  data-video-control
                  min={0}
                  max={duration > 0 ? duration : 0}
                  step={0.1}
                  value={Math.min(time, duration || 0)}
                  onChange={(event) => {
                    const next = Number(event.target.value)
                    const video = videoRef.current
                    if (video && Number.isFinite(next)) {
                      video.currentTime = next
                      setTime(next)
                    }
                  }}
                  aria-label="Video vaqti"
                  aria-valuetext={`${formatTime(time)} / ${formatTime(duration)}`}
                  className="h-1.5 min-w-0 flex-1 cursor-pointer accent-primary"
                />

                <span className="shrink-0 text-[11px] font-bold tabular-nums text-background/90 sm:text-xs">
                  {formatTime(time)} / {formatTime(duration)}
                </span>

                <button
                  type="button"
                  data-video-control
                  onClick={toggleMute}
                  aria-label={muted ? 'Ovozni yoqish' : 'Ovozni o‘chirish'}
                  className="flex size-9 shrink-0 items-center justify-center rounded-full text-background/90 transition-colors outline-none hover:bg-background/15 focus-visible:ring-3 focus-visible:ring-background/70 sm:size-10"
                >
                  {muted ? <VolumeX className="size-4.5" aria-hidden="true" /> : <Volume2 className="size-4.5" aria-hidden="true" />}
                </button>
              </div>
            </>
          )}

          {mode === 'pip' && (
            <>
              <span className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-ink/65 via-transparent to-ink/25" />

              <button
                type="button"
                data-pip-control
                onClick={close}
                aria-label="Videoni yopish"
                className="absolute right-1.5 top-1.5 z-20 flex size-8 items-center justify-center rounded-full bg-ink/75 text-background backdrop-blur-md transition-colors outline-none hover:bg-ink focus-visible:ring-3 focus-visible:ring-background/70"
              >
                <X className="size-4" aria-hidden="true" />
              </button>

              <div className="absolute inset-x-2 bottom-2 z-20 flex items-center justify-between gap-2">
                <button
                  type="button"
                  data-pip-control
                  onClick={togglePlay}
                  aria-label={playing ? 'Pauza' : 'Ijro etish'}
                  className="flex size-9 items-center justify-center rounded-full bg-card/95 text-primary shadow-md transition-transform outline-none hover:scale-105 focus-visible:ring-3 focus-visible:ring-background/70 active:scale-95"
                >
                  {playing ? (
                    <Pause className="size-4 fill-current" aria-hidden="true" />
                  ) : (
                    <Play className="size-4 translate-x-px fill-current" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  data-pip-control
                  onClick={expand}
                  aria-label="Katta ekranga qaytarish"
                  className="flex size-8 items-center justify-center rounded-full bg-ink/75 text-background backdrop-blur-md transition-colors outline-none hover:bg-ink focus-visible:ring-3 focus-visible:ring-background/70"
                >
                  <Maximize2 className="size-4" aria-hidden="true" />
                </button>
              </div>

              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-1 bg-background/25">
                <div className="h-full bg-primary" style={{ width: `${progress}%` }} />
              </div>
            </>
          )}
        </div>
      )}
    </FocusVideoContext.Provider>
  )
}
