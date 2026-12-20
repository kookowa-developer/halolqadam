'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { matchIntent, type IntentMatch } from '@/lib/voice/intents'
import { normalizeSpeech, scorePhraseMatch, STOP_PATTERN } from '@/lib/voice/normalize'
import { nextRoute, pageName, type SearchResult } from '@/lib/voice/site'
import {
  activeField,
  buildReadableBlocks,
  clearField,
  collectInteractive,
  fieldLabel,
  findFieldByLabel,
  findMenuToggle,
  focusField,
  isVisible,
  matchDom,
  nextFieldAfter,
  nextSectionHeading,
  setFieldValue,
  visibleFields,
  type DomCandidate,
} from '@/lib/voice/dom'
import { ROLE_HOME, ROLE_LABELS, type Role } from '@/lib/types'
import {
  MINI_GAME_SHORTCUT_EVENT,
  isGameKey,
  type GameKey,
  type MiniGameLaunchDetail,
} from '@/lib/play/games'

export type VoiceStatus = 'idle' | 'listening' | 'thinking' | 'speaking'
export type VoiceView = 'assistant' | 'settings' | 'a11y' | 'help' | 'search'

export interface VoiceSettings {
  rate: number
  volume: number
  voiceURI: string
  announcePages: boolean
  autoRead: boolean
  handsFree: boolean
  a11y: boolean
  contrast: boolean
  fontScale: number
  muted: boolean
}

export interface VoiceCommandDef {
  id: string
  label: string
  phrases: string[]
  handler: () => void
  enabled?: boolean
  sensitive?: boolean
}

export interface PendingConfirm {
  title: string
  description: string
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void
  onCancel?: () => void
}

interface SearchState {
  query: string
  loading: boolean
  results: SearchResult[]
  done: boolean
}

export interface VoiceContextValue {
  settings: VoiceSettings
  update: (patch: Partial<VoiceSettings>) => void
  status: VoiceStatus
  listening: boolean
  speaking: boolean
  reading: boolean
  recognitionSupported: boolean
  synthesisSupported: boolean
  transcript: string
  interim: string
  reply: string
  error: string | null
  panelOpen: boolean
  setPanelOpen: (open: boolean) => void
  view: VoiceView
  setView: (view: VoiceView) => void
  search: SearchState
  pageCommands: VoiceCommandDef[]
  pending: PendingConfirm | null
  startListening: (prompt?: string) => void
  stopListening: () => void
  toggleListening: () => void
  openMiniGames: (options?: { game?: GameKey; listen?: boolean }) => void
  stopSpeaking: () => void
  speak: (text: string, opts?: { interrupt?: boolean; queue?: boolean; onEnd?: () => void }) => void
  readPage: () => void
  runCommand: (text: string) => Promise<void>
  runSearch: (query: string) => Promise<void>
  openResult: (result: SearchResult) => void
  registerCommands: (commands: VoiceCommandDef[]) => () => void
  resolvePending: (yes: boolean) => void
  setA11yMode: (on: boolean) => void
  dismissStatus: () => void
}

const STORAGE_KEY = 'hq-voice-settings-v1'

const DEFAULT_SETTINGS: VoiceSettings = {
  rate: 0.95,
  volume: 1,
  voiceURI: '',
  announcePages: true,
  autoRead: false,
  handsFree: true,
  a11y: false,
  contrast: false,
  fontScale: 1,
  muted: false,
}

const NAV_ANNOUNCE: Record<string, string> = {
  '/': 'Bosh sahifaga o‘tmoqdaman.',
  '/play': 'Bola rejimini ochmoqdaman.',
  '/play/game': 'Mini o‘yinlarni ochmoqdaman.',
  '/ochiq-hisobot': 'Ochiq hisobot sahifasini ochmoqdaman.',
  '/hamkorlar': 'Hamkorlik sahifasini ochmoqdaman.',
  '/demo': 'Taqdimot rejimini ochmoqdaman.',
  '/parent': 'Ota-ona panelini ochmoqdaman.',
  '/teacher': 'Tarbiyachi panelini ochmoqdaman.',
}

const YES_PATTERN = /^(ha|xa|ha mayli|tasdiqla|tasdiqlash|tasdiqlayman|mayli|boldi|ok|okey|yes|да|jalat)$/
const NO_PATTERN = /^(yoq|yoq mayli|yoq bekor|yoq tasdiqlamayman|bekor|bekor qil|bekor qilish|no|нет)$/

interface RecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  start: () => void
  stop: () => void
  abort: () => void
  onstart: (() => void) | null
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: { error?: string }) => void) | null
  onend: (() => void) | null
}

interface SpeechRecognitionEventLike {
  resultIndex: number
  results: ArrayLike<{ isFinal: boolean; 0?: { transcript?: string } }>
}

function shortLabel(label: string, max = 46) {
  const clean = label.replace(/\s+/g, ' ').trim()
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean
}

function chunkForSpeech(text: string, max = 190): string[] {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return []
  if (clean.length <= max) return [clean]
  const sentences = clean.match(/[^.!?…]+[.!?…]*/g) ?? [clean]
  const chunks: string[] = []
  let current = ''
  const flush = () => {
    if (current.trim()) chunks.push(current.trim())
    current = ''
  }
  for (const rawSentence of sentences) {
    const sentence = rawSentence.trim()
    if (!sentence) continue
    if (sentence.length > max) {
      flush()
      let line = ''
      for (const word of sentence.split(' ')) {
        if (`${line} ${word}`.trim().length > max) {
          if (line) chunks.push(line.trim())
          line = word
        } else {
          line = `${line} ${word}`.trim()
        }
      }
      if (line) chunks.push(line.trim())
      continue
    }
    if (`${current} ${sentence}`.trim().length > max) flush()
    current = `${current} ${sentence}`.trim()
  }
  flush()
  return chunks.length ? chunks : [clean]
}

function tone(freq: number, duration = 0.16, gainValue = 0.07) {
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    const ctx = new Ctor()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.0001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(gainValue, ctx.currentTime + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + duration + 0.02)
    osc.onended = () => {
      void ctx.close().catch(() => {})
    }
  } catch {
    // Audio cues are optional.
  }
}

function extractTypedText(raw: string, hasField: boolean): string {
  const rawWords = raw.trim().split(/\s+/).filter(Boolean)
  const normWords = normalizeSpeech(raw).split(' ').filter(Boolean)
  let end = rawWords.length
  const lastTwo = normWords.slice(-2).join(' ')
  const last = normWords[normWords.length - 1] ?? ''
  if (['deb yoz', 'deb yozing', 'deb kiriting', 'deb kirit', 'deb ter'].includes(lastTwo)) end -= 2
  else if (['yoz', 'yozing', 'kiriting', 'kirit', 'ter', 'tering', 'deb'].includes(last)) end -= 1
  let start = 1
  if (hasField) {
    const markerIndex = normWords.findIndex((word) => ['maydoniga', 'katagiga', 'joyiga'].includes(word))
    if (markerIndex >= 0) start = markerIndex + 1
  }
  const slice = rawWords.slice(start, Math.max(start, end))
  return slice.join(' ').trim()
}

const VoiceContext = createContext<VoiceContextValue | null>(null)

export function useVoice(): VoiceContextValue {
  const ctx = useContext(VoiceContext)
  if (!ctx) throw new Error('useVoice must be used inside <VoiceProvider>')
  return ctx
}

export function VoiceProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const routerRef = useRef(router)
  routerRef.current = router
  const pathRef = useRef(pathname)
  pathRef.current = pathname

  const [settings, setSettings] = useState<VoiceSettings>(DEFAULT_SETTINGS)
  const settingsRef = useRef(settings)
  settingsRef.current = settings
  const [hydrated, setHydrated] = useState(false)

  const [status, setStatus] = useState<VoiceStatus>('idle')
  const [transcript, setTranscript] = useState('')
  const [interim, setInterim] = useState('')
  const [reply, setReply] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [reading, setReading] = useState(false)
  const [panelOpen, setPanelOpenState] = useState(false)
  const panelOpenRef = useRef(panelOpen)
  panelOpenRef.current = panelOpen
  const [view, setView] = useState<VoiceView>('assistant')
  const [pending, setPending] = useState<PendingConfirm | null>(null)
  const pendingRef = useRef<PendingConfirm | null>(null)
  const [search, setSearch] = useState<SearchState>({ query: '', loading: false, results: [], done: false })
  const searchRef = useRef<SearchResult[]>([])
  const [recognitionSupported, setRecognitionSupported] = useState(false)
  const recognitionSupportedRef = useRef(false)
  const [synthesisSupported, setSynthesisSupported] = useState(false)
  const [commandsVersion, setCommandsVersion] = useState(0)

  // Speech pipeline refs
  const genRef = useRef(0)
  const speechQueueRef = useRef<SpeechSynthesisUtterance[]>([])
  const speakingRef = useRef(false)
  const readingRef = useRef(false)
  const onSpeechEndRef = useRef<(() => void) | null>(null)
  const suppressInterruptRef = useRef(false)
  const speechStartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Recognition refs
  const recRef = useRef<RecognitionLike | null>(null)
  const recModeRef = useRef<'normal' | 'interrupt'>('normal')
  const wantListeningRef = useRef(false)
  const langRef = useRef('uz-UZ')
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const emptyRestartRef = useRef(0)
  const interactedRef = useRef(false)

  // Registered page commands & forward refs
  const commandsRef = useRef<Map<string, VoiceCommandDef>>(new Map())
  const runRef = useRef<(text: string) => Promise<void>>(async () => {})
  const beginRef = useRef<() => void>(() => {})
  const stopRef = useRef<() => void>(() => {})
  const startRecognitionRef = useRef<(mode?: 'normal' | 'interrupt') => void>(() => {})
  const failSessionRef = useRef<(message: string) => void>(() => {})
  const resolvePendingRef = useRef<(yes: boolean) => void>(() => {})
  const stopSpeakingRef = useRef<() => void>(() => {})

  // ── Settings persistence & page-level attributes ───────────────────────
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<VoiceSettings>
        setSettings({ ...DEFAULT_SETTINGS, ...parsed })
      }
    } catch {
      // Ignore corrupted or unavailable storage.
    }
    const win = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }
    const supported = Boolean(win.SpeechRecognition || win.webkitSpeechRecognition)
    recognitionSupportedRef.current = supported
    setRecognitionSupported(supported)
    setSynthesisSupported('speechSynthesis' in window && typeof window.SpeechSynthesisUtterance !== 'undefined')
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
    } catch {
      // Storage is optional.
    }
  }, [settings, hydrated])

  useEffect(() => {
    const root = document.documentElement
    if (settings.a11y) root.dataset.a11y = 'on'
    else delete root.dataset.a11y
    if (settings.contrast) root.dataset.a11yContrast = 'high'
    else delete root.dataset.a11yContrast
    root.style.setProperty('--hq-font-scale', String(settings.fontScale))
  }, [settings.a11y, settings.contrast, settings.fontScale])

  const update = useCallback((patch: Partial<VoiceSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }))
  }, [])

  // ── Speech synthesis ───────────────────────────────────────────────────
  function makeUtterance(text: string) {
    const utterance = new SpeechSynthesisUtterance(text)
    const current = settingsRef.current
    utterance.lang = langRef.current
    utterance.rate = current.rate
    utterance.volume = current.volume
    const voices = window.speechSynthesis.getVoices()
    const chosen = current.voiceURI ? voices.find((voice) => voice.voiceURI === current.voiceURI) : undefined
    const voice =
      chosen ??
      voices.find((v) => v.lang.toLowerCase().startsWith('uz')) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('ru')) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('tr'))
    if (voice) {
      utterance.voice = voice
      utterance.lang = voice.lang || langRef.current
    }
    return utterance
  }

  const maybeResumeListening = useCallback(() => {
    if (!wantListeningRef.current || !settingsRef.current.handsFree) return
    if (speakingRef.current || recRef.current || pendingRef.current) return
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current)
    resumeTimerRef.current = setTimeout(() => {
      resumeTimerRef.current = null
      if (
        wantListeningRef.current &&
        settingsRef.current.handsFree &&
        !speakingRef.current &&
        !recRef.current &&
        !pendingRef.current
      ) {
        startRecognitionRef.current('normal')
      }
    }, 320)
  }, [])

  const stopSpeakingCore = useCallback(() => {
    genRef.current += 1
    if (speechStartTimerRef.current) {
      clearTimeout(speechStartTimerRef.current)
      speechStartTimerRef.current = null
    }
    speechQueueRef.current = []
    onSpeechEndRef.current = null
    speakingRef.current = false
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // ignore
      }
    }
    if (recRef.current && recModeRef.current === 'interrupt') {
      const rec = recRef.current
      recRef.current = null
      try {
        rec.abort()
      } catch {
        // ignore
      }
    }
    if (readingRef.current) {
      readingRef.current = false
      setReading(false)
    }
    setStatus(wantListeningRef.current ? 'listening' : 'idle')
  }, [])

  const drainSpeech = useCallback(
    (gen: number) => {
      if (gen !== genRef.current) return
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
      const synth = window.speechSynthesis
      const next = speechQueueRef.current.shift()
      if (!next) {
        speakingRef.current = false
        const callback = onSpeechEndRef.current
        onSpeechEndRef.current = null
        if (callback) callback()
        if (readingRef.current) {
          readingRef.current = false
          setReading(false)
        }
        if (wantListeningRef.current && !settingsRef.current.handsFree && !recRef.current) {
          wantListeningRef.current = false
        }
        setStatus(wantListeningRef.current ? 'listening' : 'idle')
        maybeResumeListening()
        return
      }
      speakingRef.current = true
      setStatus('speaking')
      if (
        wantListeningRef.current &&
        settingsRef.current.handsFree &&
        !recRef.current &&
        !suppressInterruptRef.current
      ) {
        startRecognitionRef.current('interrupt')
      }
      let started = false
      let settled = false
      let startRetried = false
      let startWatchdog: ReturnType<typeof setTimeout> | null = null
      let endWatchdog: ReturnType<typeof setTimeout> | null = null
      const clearWatchdogs = () => {
        if (startWatchdog) {
          clearTimeout(startWatchdog)
          startWatchdog = null
        }
        if (endWatchdog) {
          clearTimeout(endWatchdog)
          endWatchdog = null
        }
      }
      // One utterance may fire end, error, and watchdogs in any order; only the
      // first settlement may advance the queue, otherwise drains would race.
      const settle = () => {
        if (settled) return
        settled = true
        clearWatchdogs()
        if (gen === genRef.current) drainSpeech(gen)
      }
      const kick = () => {
        try {
          if (synth.paused) synth.resume()
          synth.speak(next)
        } catch {
          settle()
        }
      }
      next.onstart = () => {
        if (settled || started) return
        started = true
        if (startWatchdog) {
          clearTimeout(startWatchdog)
          startWatchdog = null
        }
        // Safety net for engines that report "started" but never fire "end"
        // (missing audio device, or the Chromium long-utterance pause bug).
        const rate = Math.max(0.6, settingsRef.current.rate)
        const estimateMs = Math.min(45000, Math.max(2500, (next.text.length / (rate * 12)) * 1000 + 2500))
        endWatchdog = setTimeout(() => {
          if (gen !== genRef.current) {
            clearWatchdogs()
            return
          }
          settle()
        }, estimateMs)
      }
      next.onend = settle
      next.onerror = settle
      kick()
      const watchStart = () => {
        if (gen !== genRef.current || started || settled) return
        if (!startRetried) {
          // Chromium sometimes ignores speak() issued right after cancel();
          // nudge the engine and speak the same chunk once more.
          startRetried = true
          try {
            if (synth.paused) synth.resume()
          } catch {
            // ignore
          }
          kick()
          startWatchdog = setTimeout(watchStart, 1000)
          return
        }
        settle()
      }
      startWatchdog = setTimeout(watchStart, 1200)
    },
    [maybeResumeListening],
  )

  const speak = useCallback(
    (text: string, opts?: { interrupt?: boolean; queue?: boolean; onEnd?: () => void }) => {
      const clean = (text ?? '').trim()
      if (!clean) {
        opts?.onEnd?.()
        return
      }
      if (
        settingsRef.current.muted ||
        typeof window === 'undefined' ||
        !('speechSynthesis' in window) ||
        typeof window.SpeechSynthesisUtterance === 'undefined'
      ) {
        opts?.onEnd?.()
        return
      }
      const synth = window.speechSynthesis
      const chunks = chunkForSpeech(clean)
      if (opts?.queue === true) {
        const gen = genRef.current
        for (const chunk of chunks) speechQueueRef.current.push(makeUtterance(chunk))
        if (!speakingRef.current) {
          if (opts.onEnd) onSpeechEndRef.current = opts.onEnd
          if (!speechStartTimerRef.current) drainSpeech(gen)
        } else if (opts.onEnd) {
          const previous = onSpeechEndRef.current
          onSpeechEndRef.current = () => {
            previous?.()
            opts.onEnd?.()
          }
        }
        return
      }
      genRef.current += 1
      const gen = genRef.current
      speechQueueRef.current = []
      try {
        synth.cancel()
      } catch {
        // ignore
      }
      speakingRef.current = false
      if (recRef.current && recModeRef.current === 'interrupt') {
        const rec = recRef.current
        recRef.current = null
        try {
          rec.abort()
        } catch {
          // ignore
        }
      }
      for (const chunk of chunks) speechQueueRef.current.push(makeUtterance(chunk))
      onSpeechEndRef.current = opts?.onEnd ?? null
      // Start on the next tick: Chromium can drop an utterance spoken in the
      // same task as cancel(), which would leave the queue stuck.
      if (speechStartTimerRef.current) clearTimeout(speechStartTimerRef.current)
      speechStartTimerRef.current = setTimeout(() => {
        speechStartTimerRef.current = null
        drainSpeech(gen)
      }, 45)
    },
    [drainSpeech],
  )

  // ── Speech recognition ─────────────────────────────────────────────────
  const startRecognition = useCallback(
    (mode: 'normal' | 'interrupt' = 'normal') => {
      if (typeof window === 'undefined' || recRef.current) return
      const win = window as unknown as {
        SpeechRecognition?: new () => RecognitionLike
        webkitSpeechRecognition?: new () => RecognitionLike
      }
      const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition
      if (!Ctor) {
        if (mode === 'normal') {
          failSessionRef.current('Bu brauzerda ovozli aniqlash mavjud emas. Buyruqni yozib yuborishingiz mumkin.')
        }
        return
      }
      let rec: RecognitionLike
      try {
        rec = new Ctor()
      } catch {
        return
      }
      recRef.current = rec
      recModeRef.current = mode
      rec.lang = langRef.current
      rec.continuous = false
      rec.interimResults = true
      rec.maxAlternatives = 3
      let sawResult = false
      rec.onstart = () => {
        if (mode === 'normal' && !speakingRef.current) setStatus('listening')
      }
      rec.onresult = (event) => {
        let interimText = ''
        let finalText = ''
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i]
          const piece = result[0]?.transcript ?? ''
          if (result.isFinal) finalText += piece
          else interimText += piece
        }
        if (mode === 'interrupt') {
          const heard = normalizeSpeech(`${interimText} ${finalText}`)
          if (heard && STOP_PATTERN.test(heard)) {
            sawResult = true
            try {
              rec.abort()
            } catch {
              // ignore
            }
            if (recRef.current === rec) recRef.current = null
            stopSpeakingCore()
            setInterim('')
            setReply('To‘xtatildi.')
            maybeResumeListening()
          }
          return
        }
        if (interimText.trim()) {
          setInterim(interimText.trim())
          setStatus('listening')
        }
        if (finalText.trim()) {
          sawResult = true
          emptyRestartRef.current = 0
          setInterim('')
          setStatus('thinking')
          void runRef.current(finalText.trim())
        }
      }
      rec.onerror = (event) => {
        const code = event?.error ?? 'unknown'
        if (recRef.current === rec) recRef.current = null
        if (mode === 'interrupt') return
        if (code === 'aborted') return
        if (sawResult && code !== 'network') return
        if (code === 'language-not-supported') {
          if (langRef.current !== 'ru-RU') {
            langRef.current = 'ru-RU'
            startRecognitionRef.current('normal')
            return
          }
          failSessionRef.current('Bu brauzer o‘zbek tilini qo‘llab-quvvatlamaydi. Buyruqni yozib yuboring.')
          return
        }
        if (code === 'no-speech') {
          failSessionRef.current('Ovoz eshitilmadi. Mikrofon tugmasini qayta bosib, buyruqni ayting.')
          return
        }
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          failSessionRef.current('Mikrofonga ruxsat berilmagan. Brauzer manzil satridagi ruxsatni yoqing yoki buyruqni yozib yuboring.')
          return
        }
        if (code === 'network') {
          failSessionRef.current('Internet aloqasi uzildi. Ovozli aniqlash uchun internet kerak. Buyruqni yozib yuboring.')
          return
        }
        if (code === 'audio-capture') {
          failSessionRef.current('Mikrofon topilmadi. Qurilmangizda mikrofon borligini tekshiring.')
          return
        }
        failSessionRef.current('Ovozni aniqlashda xatolik yuz berdi. Qayta urinib ko‘ring yoki buyruqni yozib yuboring.')
      }
      rec.onend = () => {
        if (recRef.current === rec) recRef.current = null
        if (mode === 'interrupt' || sawResult) {
          if (sawResult) maybeResumeListening()
          return
        }
        if (wantListeningRef.current && emptyRestartRef.current < 2) {
          emptyRestartRef.current += 1
          maybeResumeListening()
        }
      }
      try {
        rec.start()
      } catch {
        if (recRef.current === rec) recRef.current = null
      }
    },
    [maybeResumeListening, stopSpeakingCore],
  )
  startRecognitionRef.current = startRecognition

  const failSession = useCallback(
    (message: string) => {
      wantListeningRef.current = false
      if (resumeTimerRef.current) {
        clearTimeout(resumeTimerRef.current)
        resumeTimerRef.current = null
      }
      setStatus('idle')
      setInterim('')
      setError(message)
      setReply(message)
      speak(message)
    },
    [speak],
  )
  failSessionRef.current = failSession

  const beginListeningSession = useCallback(
    (prompt?: string) => {
      if (!recognitionSupportedRef.current) {
        const message = 'Bu brauzerda ovozli aniqlash mavjud emas. Panelga buyruqni yozib yuborishingiz mumkin.'
        setError(message)
        setReply(message)
        setPanelOpenState(true)
        setView('assistant')
        return
      }
      interactedRef.current = true
      emptyRestartRef.current = 0
      setError(null)
      wantListeningRef.current = true
      stopSpeakingCore()
      tone(720)
      setStatus('listening')
      suppressInterruptRef.current = true
      speak(prompt?.trim() || 'Tinglayapman.', {
        interrupt: true,
        onEnd: () => {
          suppressInterruptRef.current = false
          if (wantListeningRef.current) startRecognitionRef.current('normal')
        },
      })
    },
    [speak, stopSpeakingCore],
  )
  beginRef.current = beginListeningSession

  const stopListening = useCallback(() => {
    wantListeningRef.current = false
    if (resumeTimerRef.current) {
      clearTimeout(resumeTimerRef.current)
      resumeTimerRef.current = null
    }
    if (recRef.current) {
      const rec = recRef.current
      recRef.current = null
      try {
        rec.abort()
      } catch {
        // ignore
      }
    }
    stopSpeakingCore()
    setInterim('')
    setStatus('idle')
  }, [stopSpeakingCore])
  stopRef.current = stopListening

  const toggleListening = useCallback(() => {
    const onlySpeaking = !wantListeningRef.current && !recRef.current && speakingRef.current
    if (onlySpeaking) {
      stopSpeakingCore()
      setStatus('idle')
      return
    }
    const active = wantListeningRef.current || Boolean(recRef.current)
    if (active) {
      stopListening()
      setReply('Tinglash to‘xtatildi.')
      return
    }
    beginListeningSession()
  }, [beginListeningSession, stopListening, stopSpeakingCore])

  const stopSpeaking = useCallback(() => {
    const wasReading = readingRef.current
    stopSpeakingCore()
    if (!wantListeningRef.current) setStatus('idle')
    if (wasReading) setReply('O‘qish to‘xtatildi.')
  }, [stopSpeakingCore])
  stopSpeakingRef.current = stopSpeaking

  const setPanelOpen = useCallback((open: boolean) => {
    setPanelOpenState(open)
    if (open) interactedRef.current = true
  }, [])

  const dismissStatus = useCallback(() => {
    setTranscript('')
    setInterim('')
    setReply('')
    setError(null)
  }, [])

  // ── Reading the page aloud ─────────────────────────────────────────────
  const readPage = useCallback(() => {
    interactedRef.current = true
    if (settingsRef.current.muted) {
      const message = 'Yordamchi ovozi o‘chirilgan. Avval «Ovozni yoq» deb ayting.'
      setError(message)
      setReply(message)
      return
    }
    const blocks = buildReadableBlocks()
    if (!blocks.length) {
      const message = 'Bu sahifada o‘qiladigan matn topilmadi.'
      setReply(message)
      speak(message)
      return
    }
    const text = blocks.map((block) => (/[.!?…]$/.test(block) ? block : `${block}.`)).join(' ')
    setReply(`${pageName(pathRef.current)} sahifasi o‘qilmoqda. To‘xtatish uchun «To‘xta» deb ayting.`)
    readingRef.current = true
    setReading(true)
    suppressInterruptRef.current = true
    speak('Sahifani o‘qib beraman.', { interrupt: true })
    suppressInterruptRef.current = false
    speak(text, { queue: true })
  }, [speak])

  // ── Confirmations ──────────────────────────────────────────────────────
  const openConfirm = useCallback((config: PendingConfirm) => {
    pendingRef.current = config
    setPending(config)
  }, [])

  const resolvePending = useCallback(
    (yes: boolean) => {
      const current = pendingRef.current
      if (!current) return
      pendingRef.current = null
      setPending(null)
      if (yes) {
        setReply('Tasdiqlandi.')
        current.onConfirm()
      } else {
        current.onCancel?.()
        setReply('Bekor qilindi.')
        speak('Bekor qilindi.')
      }
      maybeResumeListening()
    },
    [maybeResumeListening, speak],
  )
  resolvePendingRef.current = resolvePending

  // ── Accessibility mode ─────────────────────────────────────────────────
  const setA11yMode = useCallback(
    (on: boolean) => {
      interactedRef.current = true
      if (on) {
        update({ a11y: true, autoRead: true, fontScale: Math.max(settingsRef.current.fontScale, 1.15) })
        const message = 'Maxsus imkoniyatlar rejimi yoqildi. Endi sahifa matni o‘qib beriladi, shrift va kontrast kuchaytiriladi.'
        setReply(message)
        speak(message)
      } else {
        update({ a11y: false, autoRead: false, fontScale: 1, contrast: false })
        const message = 'Maxsus imkoniyatlar rejimi o‘chirildi.'
        setReply(message)
        speak(message)
      }
    },
    [speak, update],
  )

  // ── Search ─────────────────────────────────────────────────────────────
  const runSearch = useCallback(
    async (rawQuery: string) => {
      const query = rawQuery.trim()
      interactedRef.current = true
      setPanelOpenState(true)
      setView('search')
      if (!query) return
      setSearch({ query, loading: true, results: [], done: false })
      searchRef.current = []
      setReply(`«${query}» bo‘yicha qidirmoqdaman.`)
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`)
        if (!res.ok) throw new Error('bad response')
        const data = (await res.json()) as { results?: SearchResult[] }
        const results = Array.isArray(data.results) ? data.results : []
        searchRef.current = results
        setSearch({ query, loading: false, results, done: true })
        const message = results.length
          ? `${results.length} ta natija topildi: ${results
              .slice(0, 3)
              .map((item) => item.title)
              .join(', ')}. Ochish uchun «Birinchi natijani och» deb ayting.`
          : `«${query}» bo‘yicha hech narsa topilmadi. Boshqa so‘z bilan urinib ko‘ring.`
        setReply(message)
        speak(message)
      } catch {
        searchRef.current = []
        setSearch({ query, loading: false, results: [], done: true })
        const message = 'Qidiruvda xatolik yuz berdi. Internet aloqasini tekshirib, qayta urinib ko‘ring.'
        setError(message)
        setReply(message)
        speak(message)
      }
    },
    [speak],
  )

  const openResult = useCallback(
    (result: SearchResult) => {
      interactedRef.current = true
      setPanelOpenState(false)
      const message = `«${result.title}» ochilmoqda.`
      setReply(message)
      speak(message)
      routerRef.current.push(result.href)
    },
    [speak],
  )

  // ── Command registry ───────────────────────────────────────────────────
  const registerCommands = useCallback((list: VoiceCommandDef[]) => {
    const map = commandsRef.current
    const entries = list.map((command) => [command.id, command] as const)
    for (const [id, command] of entries) map.set(id, command)
    setCommandsVersion((version) => version + 1)
    return () => {
      for (const [id, command] of entries) {
        if (map.get(id) === command) map.delete(id)
      }
      setCommandsVersion((version) => version + 1)
    }
  }, [])

  const pageCommands = useMemo(
    () => Array.from(commandsRef.current.values()).filter((command) => command.enabled !== false),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [commandsVersion],
  )

  // ── DOM activation ─────────────────────────────────────────────────────
  const activateCandidate = useCallback(
    (candidate: DomCandidate) => {
      interactedRef.current = true
      const isLink = candidate.el instanceof HTMLAnchorElement && candidate.el.hasAttribute('href')
      const short = shortLabel(candidate.label)
      const run = () => {
        candidate.el.focus?.({ preventScroll: true })
        const form = (candidate.el as HTMLButtonElement).form ?? candidate.el.closest('form')
        if (candidate.el.getAttribute('type') === 'submit' && form && !form.checkValidity()) {
          const invalid = Array.from(form.elements).find((item) => {
            const control = item as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
            return typeof control.willValidate === 'boolean' && control.willValidate && !control.checkValidity()
          }) as HTMLElement | undefined
          if (invalid) {
            focusField(invalid)
            const message = `«${fieldLabel(invalid)}» maydonini to‘ldiring yoki to‘g‘rilang.`
            setReply(message)
            speak(message)
            return
          }
        }
        candidate.el.click()
        if (!isLink) {
          const message = `«${short}» bajarildi.`
          setReply(message)
          speak(message)
        }
      }
      if (candidate.sensitive && !candidate.selfConfirm) {
        const logoutLike = /chiqish|logout/.test(normalizeSpeech(candidate.label))
        openConfirm({
          title: logoutLike ? 'Tizimdan chiqishni tasdiqlaysizmi?' : 'Tasdiqlaysizmi?',
          description: logoutLike
            ? 'Hisobingizdan chiqasiz. Qayta kirish uchun email yoki telefon va parol kerak bo‘ladi.'
            : `«${short}» amali qaytarilmas bo‘lishi mumkin. Davom etamizmi?`,
          confirmLabel: logoutLike ? 'Ha, chiqish' : 'Ha, tasdiqlash',
          cancelLabel: 'Bekor qilish',
          onConfirm: run,
        })
        const message = `«${short}» uchun tasdiq kerak. «Ha» yoki «Yo‘q» deb ayting.`
        setReply(message)
        speak(message)
        return
      }
      run()
    },
    [openConfirm, speak],
  )

  const navigateTo = useCallback(
    (href: string, announce: string) => {
      const targetPath = href.split('?')[0]
      if (pathRef.current === targetPath) {
        const message = `Siz allaqachon «${pageName(targetPath)}» sahifasidasiz.`
        setReply(message)
        speak(message)
        return
      }
      setReply(announce)
      speak(announce)
      routerRef.current.push(href)
    },
    [speak],
  )

  const openMiniGames = useCallback(
    (options?: { game?: GameKey; listen?: boolean }) => {
      interactedRef.current = true
      const game = options?.game
      const listen = options?.listen === true && !game
      const query = new URLSearchParams()
      if (pathRef.current.startsWith('/play') && typeof window !== 'undefined') {
        const current = new URLSearchParams(window.location.search)
        if (current.get('demo') === '1') query.set('demo', '1')
        const child = current.get('child')
        if (child) query.set('child', child)
      }

      if (pathRef.current === '/play/game') {
        setPanelOpenState(false)
        window.dispatchEvent(
          new CustomEvent<MiniGameLaunchDetail>(MINI_GAME_SHORTCUT_EVENT, {
            detail: { game: game ?? null, voice: listen },
          }),
        )
        return
      }

      setPanelOpenState(false)
      if (game) {
        const label = game === 'fair-sort' ? 'Adolatli yoki noadolat' : 'Navbatni tartibla'
        const announce = `«${label}» o‘yinini ochmoqdaman.`
        setReply(announce)
        speak(announce)
        query.set('start', game)
        routerRef.current.push(`/play/game?${query.toString()}`)
        return
      }
      if (listen) {
        // The game page starts listening itself, so its spoken prompt is the
        // only narration after navigation.
        query.set('voice', '1')
        setReply('Mini o‘yinlarni ochmoqdaman.')
        routerRef.current.push(`/play/game?${query.toString()}`)
        return
      }
      const search = query.toString()
      navigateTo(
        search ? `/play/game?${search}` : '/play/game',
        NAV_ANNOUNCE['/play/game'] ?? 'Mini o‘yinlarni ochmoqdaman.',
      )
    },
    [navigateTo, speak],
  )

  const performLogout = useCallback(async () => {
    interactedRef.current = true
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } catch {
      // The page still navigates home; the cookie clears on next request if the call succeeded.
    }
    routerRef.current.push('/')
    routerRef.current.refresh()
    const message = 'Tizimdan chiqdingiz.'
    setReply(message)
    speak(message)
  }, [speak])

  // ── Intent handling ────────────────────────────────────────────────────
  const handleIntent = useCallback(
    async (intent: IntentMatch, spoken: string, raw: string): Promise<boolean> => {
      const say = (message: string, speakIt = true) => {
        setReply(message)
        if (speakIt) speak(message)
      }
      switch (intent.name) {
        case 'stop-speaking': {
          stopSpeaking()
          return true
        }
        case 'stop': {
          wantListeningRef.current = false
          if (resumeTimerRef.current) {
            clearTimeout(resumeTimerRef.current)
            resumeTimerRef.current = null
          }
          if (recRef.current) {
            const rec = recRef.current
            recRef.current = null
            try {
              rec.abort()
            } catch {
              // ignore
            }
          }
          stopSpeakingCore()
          setInterim('')
          setStatus('idle')
          setReply('To‘xtatildi.')
          return true
        }
        case 'where': {
          const heading = document.querySelector<HTMLElement>('main h1')?.innerText?.replace(/\s+/g, ' ').trim()
          const name = pageName(pathRef.current)
          const message =
            heading && normalizeSpeech(heading) !== normalizeSpeech(name)
              ? `Siz «${name}» sahifasidasiz. Sahifa sarlavhasi: ${heading}.`
              : `Siz «${name}» sahifasidasiz.`
          say(message)
          return true
        }
        case 'help': {
          const pageLabels = Array.from(commandsRef.current.values())
            .filter((command) => command.enabled !== false)
            .slice(0, 5)
            .map((command) => command.label)
          let message =
            'Quyidagi buyruqlarni aytishingiz mumkin: «Bosh sahifaga qayt», «Mini o‘yin o‘ynaymiz», «Adolatli o‘yinni boshla», «Navbat o‘yinini boshla», «Admin funksiyasiga kir», «Sozlamalarni och», «Qidiruvni och», «Bu sahifani o‘qib ber», «Pastga tush», «Orqaga qayt», «Maxsus imkoniyatlarni yoq», «Chiqish». Sahifadagi tugmalarni nomi bilan ham chaqirishingiz mumkin.'
          if (pageLabels.length) message += ` Bu sahifada: ${pageLabels.join(', ')}.`
          setReply(message)
          setPanelOpen(true)
          setView('help')
          speak(message)
          return true
        }
        case 'read-page': {
          readPage()
          return true
        }
        case 'a11y': {
          setA11yMode(intent.arg !== 'off')
          return true
        }
        case 'contrast': {
          const on = intent.arg !== 'off'
          update({ contrast: on })
          say(on ? 'Yuqori kontrast yoqildi.' : 'Yuqori kontrast o‘chirildi.')
          return true
        }
        case 'font': {
          const step = intent.arg === 'down' ? -0.1 : 0.1
          const nextScale = Math.min(1.6, Math.max(1, Math.round((settingsRef.current.fontScale + step) * 100) / 100))
          update({ fontScale: nextScale })
          say(`Shrift o‘lchami ${Math.round(nextScale * 100)} foiz.`)
          return true
        }
        case 'rate': {
          const step = intent.arg === 'down' ? -0.1 : 0.1
          const nextRate = Math.min(1.5, Math.max(0.6, Math.round((settingsRef.current.rate + step) * 100) / 100))
          update({ rate: nextRate })
          say(intent.arg === 'down' ? 'Sekinroq gapiraman.' : 'Tezroq gapiraman.')
          return true
        }
        case 'volume': {
          const step = intent.arg === 'down' ? -0.15 : 0.15
          const nextVolume = Math.min(1, Math.max(0, Math.round((settingsRef.current.volume + step) * 100) / 100))
          update({ volume: nextVolume })
          say(`Ovoz balandligi ${Math.round(nextVolume * 100)} foiz.`)
          return true
        }
        case 'mute': {
          if (intent.arg === 'on') {
            const dom = matchDom(spoken)
            if (dom?.kind === 'single') {
              activateCandidate(dom.candidate)
              return true
            }
            update({ muted: true })
            setReply('Yordamchi ovozi o‘chirildi. Yoqish uchun «Ovozni yoq» deb ayting.')
            return true
          }
          update({ muted: false })
          setReply('Yordamchi ovozi yoqildi.')
          speak('Yordamchi ovozi yoqildi.')
          return true
        }
        case 'search-open': {
          setPanelOpen(true)
          setView('search')
          setSearch({ query: '', loading: false, results: [], done: false })
          say('Qidiruv ochildi. Nima qidiramiz? «Qidiruvga ... yoz» deb ayting.')
          return true
        }
        case 'search-query': {
          await runSearch(intent.arg ?? '')
          return true
        }
        case 'open-result': {
          const first = searchRef.current[0]
          if (first) openResult(first)
          else say('Avval qidiruvni ochib, biror narsa qidiring.')
          return true
        }
        case 'profile': {
          const me = await fetch('/api/me')
            .then((res) => (res.ok ? res.json() : null))
            .catch(() => null)
          const user = me?.user as { fullName?: string; role?: Role } | null | undefined
          if (!user?.role) {
            say('Siz hozir tizimga kirmagansiz. Kirish sahifasini ochmoqdaman.')
            routerRef.current.push('/auth')
            return true
          }
          const home = ROLE_HOME[user.role] ?? '/'
          const roleLabel = ROLE_LABELS[user.role] ?? ''
          if (pathRef.current === home) {
            say(`Siz allaqachon profilingizdasiz. ${user.fullName ?? ''}, ${roleLabel}.`)
          } else {
            say(`Profilingizni ochmoqdaman. ${user.fullName ?? ''}, ${roleLabel}.`)
            routerRef.current.push(home)
          }
          return true
        }
        case 'settings': {
          setPanelOpen(true)
          setView('settings')
          say('Sozlamalar ochildi. Ovoz tezligi, balandligi va boshqa sozlamalarni shu yerda o‘zgartirishingiz mumkin.')
          return true
        }
        case 'mini-game': {
          openMiniGames({ game: isGameKey(intent.arg) ? intent.arg : undefined })
          return true
        }
        case 'navigate': {
          const href = intent.arg ?? '/'
          navigateTo(href, NAV_ANNOUNCE[href] ?? `«${pageName(href)}» sahifasini ochmoqdaman.`)
          return true
        }
        case 'login': {
          if (pathRef.current === '/auth') return false
          navigateTo('/auth', 'Kirish sahifasini ochmoqdaman.')
          return true
        }
        case 'register': {
          if (pathRef.current === '/auth') return false
          navigateTo('/auth?mode=register', 'Ro‘yxatdan o‘tish sahifasini ochmoqdaman.')
          return true
        }
        case 'logout': {
          openConfirm({
            title: 'Tizimdan chiqishni tasdiqlaysizmi?',
            description: 'Hisobingizdan chiqasiz. Qayta kirish uchun email yoki telefon va parol kerak bo‘ladi.',
            confirmLabel: 'Ha, chiqish',
            cancelLabel: 'Bekor qilish',
            onConfirm: () => {
              void performLogout()
            },
          })
          say('Tizimdan chiqish uchun tasdiq kerak. «Ha» yoki «Yo‘q» deb ayting.')
          return true
        }
        case 'back':
        case 'prev-page': {
          say('Orqaga qaytmoqdaman.')
          if (window.history.length > 1) routerRef.current.back()
          return true
        }
        case 'next-page': {
          const next = nextRoute(pathRef.current)
          if (next) {
            navigateTo(next, `Keyingi sahifaga — «${pageName(next)}» ga o‘tmoqdaman.`)
            return true
          }
          const section = nextSectionHeading()
          if (section) {
            section.el.scrollIntoView({ behavior: settingsRef.current.a11y ? 'auto' : 'smooth', block: 'start' })
            say(`Keyingi bo‘lim: ${section.title}.`)
          } else {
            say('Bu sahifaning oxiridamiz.')
          }
          return true
        }
        case 'scroll': {
          const behavior: ScrollBehavior = settingsRef.current.a11y ? 'auto' : 'smooth'
          if (intent.arg === 'top') window.scrollTo({ top: 0, behavior })
          else if (intent.arg === 'bottom') window.scrollTo({ top: document.documentElement.scrollHeight, behavior })
          else if (intent.arg === 'up') window.scrollBy({ top: -window.innerHeight * 0.75, behavior })
          else window.scrollBy({ top: window.innerHeight * 0.75, behavior })
          setReply(intent.arg === 'up' || intent.arg === 'top' ? 'Yuqoriga.' : 'Pastga.')
          return true
        }
        case 'menu': {
          const toggle = findMenuToggle()
          if (!toggle) {
            say('Bu sahifada menyu tugmasi topilmadi. Sahifadagi havolalarni nomi bilan chaqirishingiz mumkin.')
            return true
          }
          const expanded = toggle.getAttribute('aria-expanded')
          const wantOpen = intent.arg !== 'close'
          if (expanded === null || (expanded === 'true') !== wantOpen) {
            toggle.focus({ preventScroll: true })
            toggle.click()
            say(wantOpen ? 'Menyu ochildi.' : 'Menyu yopildi.')
          } else {
            say(wantOpen ? 'Menyu allaqachon ochiq.' : 'Menyu allaqachon yopiq.')
          }
          return true
        }
        case 'edit': {
          const fields = visibleFields()
          const current = activeField() ?? fields[0] ?? null
          if (!current) {
            say('Bu sahifada tahrirlanadigan maydon topilmadi.')
            return true
          }
          focusField(current)
          say(
            `Tahrirlash boshlandi. «${fieldLabel(current)}» maydoni tanlandi. Matn kiritish uchun «yoz ...» deb ayting yoki «Keyingisiga o‘t» deb keyingi maydonga o‘ting.`,
          )
          return true
        }
        case 'next-field': {
          const next = nextFieldAfter(activeField())
          if (!next) {
            say('Keyingi maydon topilmadi.')
            return true
          }
          focusField(next.el)
          say(
            next.isSubmit
              ? `«${fieldLabel(next.el)}» tugmasi tanlandi. «Tasdiqlash» yoki «Yuborish» deb bosing.`
              : `Keyingi maydon: «${fieldLabel(next.el)}».`,
          )
          return true
        }
        case 'type': {
          let target: HTMLElement | null = null
          if (intent.field) {
            target = findFieldByLabel(intent.field)
            if (!target) {
              say(`«${intent.field}» nomli maydon topilmadi.`)
              return true
            }
          } else {
            target = activeField() ?? visibleFields()[0] ?? null
          }
          if (!target) {
            say('Kiritish uchun maydon topilmadi.')
            return true
          }
          const typed = extractTypedText(raw, Boolean(intent.field)) || intent.arg || ''
          if (!typed) {
            say('Nima yozishni aytmadingiz. Masalan: «yoz Aziz».')
            return true
          }
          if (!setFieldValue(target, typed)) {
            say('Bu maydonga matn kiritib bo‘lmadi.')
            return true
          }
          focusField(target)
          say(`«${fieldLabel(target)}» maydoniga yozdim.`)
          return true
        }
        case 'clear-field': {
          const target = activeField() ?? visibleFields()[0] ?? null
          if (!target) {
            say('Tozalash uchun maydon topilmadi.')
            return true
          }
          clearField(target)
          focusField(target)
          say(`«${fieldLabel(target)}» maydoni tozalandi.`)
          return true
        }
        case 'affirm': {
          const pick = collectInteractive().find((candidate) => {
            const norm = normalizeSpeech(candidate.label)
            return /^ha\b/.test(norm) || norm.includes('tasdiq')
          })
          if (pick) {
            pick.el.focus({ preventScroll: true })
            pick.el.click()
            say(`«${shortLabel(pick.label)}» tanlandi.`)
          } else {
            say('Hozir tasdiqlash kutilmayapti.')
          }
          return true
        }
        case 'deny': {
          const pick = collectInteractive().find((candidate) => {
            const norm = normalizeSpeech(candidate.label)
            return /^(yoq|bekor)\b/.test(norm)
          })
          if (pick) {
            pick.el.focus({ preventScroll: true })
            pick.el.click()
            say('Bekor qilindi.')
          } else {
            say('Bekor qilish uchun ochiq amal yo‘q.')
          }
          return true
        }
        default:
          return false
      }
    },
    [
      activateCandidate,
      navigateTo,
      openConfirm,
      openMiniGames,
      openResult,
      performLogout,
      readPage,
      runSearch,
      setA11yMode,
      speak,
      stopSpeaking,
      stopSpeakingCore,
      update,
    ],
  )

  // ── The command pipeline ───────────────────────────────────────────────
  const runCommand = useCallback(
    async (rawInput: string) => {
      const raw = (rawInput ?? '').trim()
      const spoken = normalizeSpeech(raw)
      if (!spoken) return
      interactedRef.current = true
      setError(null)
      setTranscript(raw)
      setReply('')

      const pendingNow = pendingRef.current
      if (pendingNow) {
        if (YES_PATTERN.test(spoken) || /\b(tasdiqla|tasdiqlayman)\b/.test(spoken)) {
          resolvePending(true)
          return
        }
        if (NO_PATTERN.test(spoken) || /^yoq\b/.test(spoken) || /^bekor/.test(spoken)) {
          resolvePending(false)
          return
        }
        speak('Iltimos, «Ha» yoki «Yo‘q» deb javob bering.')
        return
      }

      // 1) Page-specific commands registered by components (kid game, episode player…)
      let bestCommand: { command: VoiceCommandDef; score: number } | null = null
      for (const command of commandsRef.current.values()) {
        if (command.enabled === false) continue
        let best = 0
        for (const phrase of command.phrases) best = Math.max(best, scorePhraseMatch(spoken, phrase))
        best = Math.max(best, scorePhraseMatch(spoken, command.label))
        if (best >= 60 && (!bestCommand || best > bestCommand.score)) bestCommand = { command, score: best }
      }
      if (bestCommand) {
        const { command } = bestCommand
        if (command.sensitive) {
          openConfirm({
            title: 'Tasdiqlaysizmi?',
            description: `«${shortLabel(command.label)}» amalini bajarishdan oldin tasdiq kerak.`,
            confirmLabel: 'Ha, tasdiqlash',
            cancelLabel: 'Bekor qilish',
            onConfirm: () => command.handler(),
          })
          const message = `«${shortLabel(command.label)}» uchun tasdiq kerak. «Ha» yoki «Yo‘q» deb ayting.`
          setReply(message)
          speak(message)
        } else {
          command.handler()
        }
        return
      }

      // 2) A control whose voice name matches the spoken command exactly
      //    ("Saqlash", "Chiqish", "sinov hisobi admin") always wins over
      //    natural-language guesses, so saying a button's name activates it.
      const exactDom = matchDom(spoken, 140)
      if (exactDom) {
        if (exactDom.kind === 'single') {
          activateCandidate(exactDom.candidate)
          return
        }
        const names = exactDom.options.map((option) => `«${shortLabel(option.label, 28)}»`).join(' yoki ')
        const message = `Bu buyruqqa bir nechta tugma mos keldi: ${names}. Iltimos, aniqroq ayting.`
        setReply(message)
        speak(message)
        return
      }

      // 3) Built-in natural-language intents
      const intent = matchIntent(spoken)
      if (intent) {
        const handled = await handleIntent(intent, spoken, raw)
        if (handled) return
      }

      // 4) Anything visible on the page: buttons, links, tabs, switches
      const dom = matchDom(spoken)
      if (dom) {
        if (dom.kind === 'single') {
          activateCandidate(dom.candidate)
          return
        }
        const names = dom.options.map((option) => `«${shortLabel(option.label, 28)}»`).join(' yoki ')
        const message = `Bu buyruqqa bir nechta tugma mos keldi: ${names}. Iltimos, aniqroq ayting.`
        setReply(message)
        speak(message)
        return
      }

      const message = 'Kechirasiz, bu buyruqni tushunmadim. «Nima qilishim mumkin?» deb so‘rang yoki buyruqni boshqacha ayting.'
      setReply(message)
      speak(message)
    },
    [activateCandidate, handleIntent, openConfirm, resolvePending, speak],
  )
  runRef.current = runCommand

  // ── Page change narration & auto-reading ───────────────────────────────
  const previousPathRef = useRef(pathname)
  useEffect(() => {
    if (previousPathRef.current === pathname) return
    previousPathRef.current = pathname
    searchRef.current = []
    setSearch({ query: '', loading: false, results: [], done: false })
    setView((current) => (current === 'search' ? 'assistant' : current))
    setInterim('')
    const params = new URLSearchParams(window.location.search)
    const handledByMiniGameShortcut =
      pathname === '/play/game' && (params.get('voice') === '1' || isGameKey(params.get('start')))
    if (handledByMiniGameShortcut) return
    const current = settingsRef.current
    const shouldAnnounce = (interactedRef.current || current.a11y) && current.announcePages && !current.muted
    const shouldRead = current.a11y && current.autoRead
    if (!shouldAnnounce && !shouldRead) return
    const name = pageName(pathname)
    const timer = setTimeout(() => {
      if (settingsRef.current.a11y && settingsRef.current.autoRead) {
        const message = `Siz «${name}» sahifasidasiz.`
        setReply(message)
        speak(message, { interrupt: true })
        if (settingsRef.current.muted) return
        const blocks = buildReadableBlocks()
        if (!blocks.length) return
        readingRef.current = true
        setReading(true)
        speak(
          blocks.map((block) => (/[.!?…]$/.test(block) ? block : `${block}.`)).join(' '),
          { queue: true },
        )
      } else if (shouldAnnounce) {
        const message = `Siz «${name}» sahifasidasiz.`
        setReply(message)
        speak(message, { interrupt: true })
      }
    }, 550)
    return () => clearTimeout(timer)
  }, [pathname, speak])

  // Announce + auto-read on first load when accessibility mode is already on.
  const initialReadRef = useRef(false)
  useEffect(() => {
    if (!hydrated || initialReadRef.current) return
    initialReadRef.current = true
    const current = settingsRef.current
    if (current.a11y && current.autoRead && !current.muted) {
      const timer = setTimeout(() => readPage(), 900)
      return () => clearTimeout(timer)
    }
  }, [hydrated, readPage])

  // ── Verbal notifications for alerts/status messages on the page ────────
  useEffect(() => {
    const seen = new Map<string, number>()
    const announce = (text: string) => {
      const clean = text.replace(/\s+/g, ' ').trim().slice(0, 240)
      if (clean.length < 3) return
      const now = Date.now()
      if ((seen.get(clean) ?? 0) + 4000 > now) return
      seen.set(clean, now)
      setReply(clean)
      speak(clean)
    }
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of Array.from(mutation.addedNodes)) {
          if (!(node instanceof HTMLElement)) continue
          const targets: HTMLElement[] = []
          if (node.matches('[role="alert"], [role="status"]')) targets.push(node)
          node.querySelectorAll<HTMLElement>('[role="alert"], [role="status"]').forEach((el) => targets.push(el))
          for (const el of targets) {
            if (el.closest('[data-voice-ui]') || !isVisible(el)) continue
            const text = el.textContent ?? ''
            if (el.getAttribute('role') === 'alert') setError(text.replace(/\s+/g, ' ').trim())
            announce(text)
          }
        }
      }
    })
    observer.observe(document.body, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [speak])

  // ── Keyboard shortcuts ─────────────────────────────────────────────────
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing) return
      if (event.altKey && !event.ctrlKey && !event.metaKey && event.code === 'KeyG') {
        event.preventDefault()
        openMiniGames({ listen: true })
        return
      }
      if (event.altKey && !event.ctrlKey && !event.metaKey && event.code === 'KeyM') {
        event.preventDefault()
        if (wantListeningRef.current || recRef.current) stopRef.current()
        else beginRef.current()
        return
      }
      if (event.key !== 'Escape') return
      const active = document.activeElement
      const inInput =
        active instanceof HTMLElement && active.matches('input, textarea, select, [contenteditable="true"]')
      if (pendingRef.current) {
        event.preventDefault()
        resolvePendingRef.current(false)
        return
      }
      if (panelOpenRef.current) {
        if (!inInput) {
          event.preventDefault()
          setPanelOpenState(false)
        }
        return
      }
      if (speakingRef.current) {
        stopSpeakingRef.current()
        return
      }
      if (wantListeningRef.current) stopRef.current()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [openMiniGames])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current)
      if (recRef.current) {
        try {
          recRef.current.abort()
        } catch {
          // ignore
        }
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel()
        } catch {
          // ignore
        }
      }
    }
  }, [])

  // Small integration hook for automated tests: window.__hqVoice.run('adminni och')
  useEffect(() => {
    const win = window as unknown as { __hqVoice?: { run: (text: string) => Promise<void>; toggle: () => void; stop: () => void } }
    win.__hqVoice = {
      run: (text: string) => runRef.current(text),
      toggle: () => {
        if (wantListeningRef.current || recRef.current) stopRef.current()
        else beginRef.current()
      },
      stop: () => stopRef.current(),
    }
    return () => {
      delete win.__hqVoice
    }
  }, [])

  const value: VoiceContextValue = {
    settings,
    update,
    status,
    listening: status === 'listening',
    speaking: status === 'speaking',
    reading,
    recognitionSupported,
    synthesisSupported,
    transcript,
    interim,
    reply,
    error,
    panelOpen,
    setPanelOpen,
    view,
    setView,
    search,
    pageCommands,
    pending,
    startListening: beginListeningSession,
    stopListening,
    toggleListening,
    openMiniGames,
    stopSpeaking,
    speak,
    readPage,
    runCommand,
    runSearch,
    openResult,
    registerCommands,
    resolvePending,
    setA11yMode,
    dismissStatus,
  }

  return <VoiceContext.Provider value={value}>{children}</VoiceContext.Provider>
}
