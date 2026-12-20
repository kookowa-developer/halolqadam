'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  AudioLines,
  Check,
  Eye,
  FileText,
  Film,
  Headphones,
  Loader2,
  Mic,
  MicOff,
  Search,
  Send,
  ShieldCheck,
  Square,
  Volume2,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { VOICE_HELP_GROUPS } from '@/lib/voice/site'
import { cn } from '@/lib/utils'
import { useVoice, type VoiceView } from './voice-provider'

const TABS: { key: VoiceView; label: string }[] = [
  { key: 'assistant', label: 'Yordamchi' },
  { key: 'settings', label: 'Sozlamalar' },
  { key: 'a11y', label: 'Imkoniyat' },
]

const QUICK_COMMANDS = ['Nima qilishim mumkin?', 'Qayerdaman?', 'Bu sahifani o‘qib ber']

function ToggleRow({
  id,
  label,
  description,
  checked,
  onChange,
}: {
  id: string
  label: string
  description?: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-2xl border border-border bg-background/60 px-4 py-3">
      <div className="min-w-0">
        <label htmlFor={id} className="block cursor-pointer text-sm font-bold text-ink">
          {label}
        </label>
        {description && <p className="mt-0.5 text-xs font-semibold leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={(value) => onChange(Boolean(value))} className="mt-0.5" />
    </div>
  )
}

function BackButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 self-start rounded-full px-2 py-1 -ml-2 text-sm font-bold text-muted-foreground transition-colors hover:text-primary"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      {label}
    </button>
  )
}

export function VoicePanel() {
  const voice = useVoice()
  const {
    panelOpen,
    setPanelOpen,
    view,
    setView,
    settings,
    update,
    status,
    listening,
    speaking,
    reading,
    recognitionSupported,
    synthesisSupported,
    transcript,
    interim,
    reply,
    error,
    search,
    pageCommands,
    toggleListening,
    stopSpeaking,
    speak,
    readPage,
    runCommand,
    runSearch,
    openResult,
    setA11yMode,
  } = voice

  const [textCommand, setTextCommand] = useState('')
  const textInputRef = useRef<HTMLInputElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const [searchText, setSearchText] = useState('')
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const load = () => setVoices(window.speechSynthesis.getVoices())
    load()
    window.speechSynthesis.addEventListener('voiceschanged', load)
    return () => window.speechSynthesis.removeEventListener('voiceschanged', load)
  }, [])

  useEffect(() => {
    if (!panelOpen) return
    if (view === 'search') {
      const timer = setTimeout(() => searchInputRef.current?.focus(), 60)
      return () => clearTimeout(timer)
    }
  }, [panelOpen, view])

  useEffect(() => {
    if (view === 'search' && search.query) setSearchText(search.query)
  }, [view, search.query])

  const sortedVoices = useMemo(() => {
    const priority = (lang: string) => {
      const lower = lang.toLowerCase()
      if (lower.startsWith('uz')) return 0
      if (lower.startsWith('ru')) return 1
      if (lower.startsWith('tr')) return 2
      return 3
    }
    return [...voices].sort((a, b) => priority(a.lang) - priority(b.lang) || a.name.localeCompare(b.name))
  }, [voices])

  if (!panelOpen) return null

  const statusLabel =
    status === 'listening' ? 'Tinglayapman' : status === 'speaking' ? 'Gapirmoqda' : status === 'thinking' ? 'Bajarilmoqda' : 'Tayyor'
  const dotClass =
    status === 'listening'
      ? 'bg-destructive animate-pulse'
      : status === 'speaking'
        ? 'bg-primary animate-pulse'
        : status === 'thinking'
          ? 'bg-sun-foreground'
          : 'bg-mint'

  const submitTextCommand = () => {
    const command = textCommand.trim()
    if (!command) return
    setTextCommand('')
    void runCommand(command)
  }

  const submitSearch = () => {
    const query = searchText.trim()
    if (!query) return
    void runSearch(query)
  }

  const changeFontScale = (value: number) => {
    update({ fontScale: Math.min(1.6, Math.max(1, Math.round(value * 100) / 100)) })
  }

  return (
    <section
      data-voice-ui
      role="dialog"
      aria-modal="false"
      aria-label="Ovozli yordamchi paneli"
      className="hq-voice-in fixed inset-x-3 bottom-3 z-[70] flex max-h-[min(46rem,calc(100dvh-1.5rem))] flex-col overflow-hidden rounded-[2rem] border border-border bg-card shadow-[0_40px_90px_-40px_var(--color-ink)] sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[24.5rem]"
    >
      <header className="flex items-start justify-between gap-3 border-b border-border/70 px-5 pb-4 pt-5">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-lilac text-primary">
            <AudioLines className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-lg font-semibold leading-tight text-ink">Ovozli yordamchi</h2>
            <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
              <span className={cn('size-1.5 rounded-full', dotClass)} aria-hidden="true" />
              {statusLabel}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setPanelOpen(false)}
          className="-mr-1 -mt-1 flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label="Panelni yopish"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-5">
        {view === 'search' ? (
          <>
            <BackButton label="Yordamchiga qaytish" onClick={() => setView('assistant')} />
            <form
              onSubmit={(event) => {
                event.preventDefault()
                submitSearch()
              }}
              className="flex items-center gap-2"
            >
              <label htmlFor="hq-voice-search" className="sr-only">
                Qidiruv so‘zi
              </label>
              <Input
                ref={searchInputRef}
                id="hq-voice-search"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Masalan: adolat yoki hisobot"
                className="h-11 rounded-full"
                autoComplete="off"
                enterKeyHint="search"
              />
              <Button type="submit" aria-label="Qidirish" className="size-11 shrink-0 rounded-full p-0">
                <Search className="size-4" aria-hidden="true" />
              </Button>
            </form>
            <p className="text-xs font-semibold leading-relaxed text-muted-foreground">
              Ovoz bilan ham aytishingiz mumkin: «Qidiruvga adolat yoz».
            </p>
            {search.loading && (
              <p className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Qidirilmoqda…
              </p>
            )}
            {!search.loading && search.done && search.results.length === 0 && (
              <p className="rounded-2xl bg-muted px-4 py-3 text-sm font-semibold text-muted-foreground">
                «{search.query}» bo‘yicha hech narsa topilmadi.
              </p>
            )}
            {search.results.length > 0 && (
              <ul className="flex flex-col gap-2" aria-label="Qidiruv natijalari">
                {search.results.map((result) => (
                  <li key={result.id}>
                    <button
                      type="button"
                      onClick={() => openResult(result)}
                      className="flex w-full items-start gap-3 rounded-2xl border border-border bg-background/60 px-4 py-3 text-left transition-colors hover:border-primary/50 hover:bg-lilac/50"
                    >
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-lilac text-primary">
                        {result.kind === 'episode' ? (
                          <Film className="size-4" aria-hidden="true" />
                        ) : (
                          <FileText className="size-4" aria-hidden="true" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-bold text-ink">{result.title}</span>
                        <span className="mt-0.5 block text-xs font-semibold text-muted-foreground">{result.subtitle}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : view === 'help' ? (
          <>
            <BackButton label="Yordamchiga qaytish" onClick={() => setView('assistant')} />
            {pageCommands.length > 0 && (
              <div>
                <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-ink">Bu sahifadagi buyruqlar</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {pageCommands.map((command) => (
                    <button
                      key={command.id}
                      type="button"
                      onClick={() => void runCommand(command.phrases[0] ?? command.label)}
                      className="rounded-full bg-lilac px-3 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                    >
                      {command.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {VOICE_HELP_GROUPS.map((group) => (
              <div key={group.title}>
                <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-ink">{group.title}</h3>
                <ul className="mt-2 flex flex-col gap-1.5">
                  {group.items.map((item) => (
                    <li key={item.say}>
                      <button
                        type="button"
                        onClick={() => void runCommand(item.say)}
                        className="flex w-full items-baseline justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-muted"
                      >
                        <span className="text-sm font-bold text-ink">«{item.say}»</span>
                        <span className="shrink-0 text-xs font-semibold text-muted-foreground">{item.hint}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <p className="rounded-2xl bg-muted px-4 py-3 text-xs font-semibold leading-relaxed text-muted-foreground">
              Asosiy til — o‘zbek (lotin). Tizim kirill yozuvi, rus va ingliz tilidagi buyruqlarni ham tushunishga moslashgan.
            </p>
          </>
        ) : (
          <>
            <div role="tablist" aria-label="Yordamchi bo‘limlari" className="grid grid-cols-3 gap-1 rounded-full bg-muted p-1">
              {TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={view === tab.key}
                  onClick={() => setView(tab.key)}
                  className={cn(
                    'h-9 rounded-full text-sm font-semibold transition-all',
                    view === tab.key ? 'bg-card text-ink shadow-sm' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {view === 'assistant' && (
              <>
                <button
                  type="button"
                  onClick={toggleListening}
                  aria-pressed={listening}
                  className={cn(
                    'flex h-13 w-full items-center justify-center gap-2.5 rounded-full px-5 text-base font-bold transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                    listening
                      ? 'bg-destructive text-primary-foreground'
                      : 'bg-primary text-primary-foreground hover:bg-primary/90',
                  )}
                >
                  {listening ? (
                    <>
                      <Square className="size-5" aria-hidden="true" />
                      Tinglashni to‘xtatish
                    </>
                  ) : (
                    <>
                      <Mic className="size-5" aria-hidden="true" />
                      Gapirishni boshlash
                    </>
                  )}
                </button>

                {(listening || speaking) && (
                  <div className="flex h-6 items-center justify-center gap-1" aria-hidden="true">
                    {[0, 1, 2, 3, 4].map((bar) => (
                      <span key={bar} className="hq-voice-bar h-5 w-1.5 rounded-full bg-primary" />
                    ))}
                  </div>
                )}

                {!recognitionSupported && (
                  <p className="flex items-start gap-2 rounded-2xl bg-sun/30 px-4 py-3 text-sm font-semibold leading-relaxed text-sun-foreground">
                    <MicOff className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    <span>
                      Bu brauzer yoki qurilmada ovozli aniqlash mavjud emas. Quyidagi maydonga buyruqni yozib yuboring — tizim xuddi
                      shunday ishlaydi.
                    </span>
                  </p>
                )}

                <div className="flex flex-col gap-1.5 rounded-2xl border border-border bg-background/60 p-4" aria-live="polite">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Siz aytdingiz</p>
                  <p className={cn('min-h-6 text-base font-semibold', interim && !transcript ? 'italic text-muted-foreground' : 'text-ink')}>
                    {interim || transcript || '—'}
                  </p>
                  {reply && reply !== error && (
                    <>
                      <p className="mt-1.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Yordamchi</p>
                      <p className="text-sm font-semibold leading-relaxed text-foreground/85">{reply}</p>
                    </>
                  )}
                  {error && (
                    <p role="alert" className="mt-1 flex items-start gap-2 rounded-xl bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">
                      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      <span>{error}</span>
                    </p>
                  )}
                </div>

                <form
                  onSubmit={(event) => {
                    event.preventDefault()
                    submitTextCommand()
                  }}
                  className="flex items-center gap-2"
                >
                  <label htmlFor="hq-voice-text" className="sr-only">
                    Buyruqni yozing
                  </label>
                  <Input
                    ref={textInputRef}
                    id="hq-voice-text"
                    value={textCommand}
                    onChange={(event) => setTextCommand(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) {
                        event.preventDefault()
                      }
                    }}
                    placeholder="Buyruqni yozing: «adminni och»"
                    className="h-11 rounded-full"
                    autoComplete="off"
                    enterKeyHint="send"
                  />
                  <Button type="submit" aria-label="Buyruqni yuborish" className="size-11 shrink-0 rounded-full p-0">
                    <Send className="size-4" aria-hidden="true" />
                  </Button>
                </form>

                <div className="flex flex-wrap gap-1.5">
                  {QUICK_COMMANDS.map((command) => (
                    <button
                      key={command}
                      type="button"
                      onClick={() => void runCommand(command)}
                      className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground transition-colors hover:border-primary/50 hover:text-primary"
                    >
                      {command}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" className="h-10 rounded-full px-4 text-sm font-semibold" onClick={() => setView('help')}>
                    Buyruqlar ro‘yxati
                  </Button>
                  <Button variant="outline" className="h-10 rounded-full px-4 text-sm font-semibold" onClick={() => setView('search')}>
                    <Search className="size-4" aria-hidden="true" />
                    Qidiruv
                  </Button>
                  {speaking && (
                    <Button variant="outline" className="h-10 rounded-full px-4 text-sm font-semibold" onClick={stopSpeaking}>
                      <Square className="size-4" aria-hidden="true" />
                      To‘xtatish
                    </Button>
                  )}
                </div>

                <p className="text-xs font-semibold leading-relaxed text-muted-foreground">
                  Mikrofon faqat siz tugmani bosganingizda tinglaydi. Ovoz brauzerning o‘zida qayta ishlanadi. Klaviatura: Alt+M —
                  mikrofon, Alt+G — mini o‘yinlar, Esc — yopish yoki to‘xtatish.
                </p>
              </>
            )}

            {view === 'settings' && (
              <>
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="hq-voice-rate" className="text-sm font-bold text-ink">
                      Gapirish tezligi
                    </label>
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-bold text-muted-foreground">
                      {settings.rate.toFixed(2)}×
                    </span>
                  </div>
                  <input
                    id="hq-voice-rate"
                    type="range"
                    min={0.6}
                    max={1.5}
                    step={0.05}
                    value={settings.rate}
                    onChange={(event) => update({ rate: Number(event.target.value) })}
                    className="h-2 w-full cursor-pointer accent-primary"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="hq-voice-volume" className="text-sm font-bold text-ink">
                      Ovoz balandligi
                    </label>
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-bold text-muted-foreground">
                      {Math.round(settings.volume * 100)}%
                    </span>
                  </div>
                  <input
                    id="hq-voice-volume"
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.volume}
                    onChange={(event) => update({ volume: Number(event.target.value) })}
                    className="h-2 w-full cursor-pointer accent-primary"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label htmlFor="hq-voice-select" className="text-sm font-bold text-ink">
                    Ovoz
                  </label>
                  <select
                    id="hq-voice-select"
                    value={settings.voiceURI}
                    onChange={(event) => update({ voiceURI: event.target.value })}
                    className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm font-semibold text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <option value="">Avtomatik (o‘zbekcha ovoz)</option>
                    {sortedVoices.map((voice) => (
                      <option key={voice.voiceURI} value={voice.voiceURI}>
                        {voice.name} ({voice.lang})
                      </option>
                    ))}
                  </select>
                  {sortedVoices.length === 0 && (
                    <p className="text-xs font-semibold text-muted-foreground">
                      Bu qurilmada tizim ovoqlari topilmadi — brauzer standart ovozi ishlatiladi.
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    className="h-10 rounded-full px-4 text-sm font-semibold"
                    disabled={!synthesisSupported}
                    onClick={() => speak('Salom! Men HalolQadam ovozli yordamchisiman.', { interrupt: true })}
                  >
                    <Volume2 className="size-4" aria-hidden="true" />
                    Sinab ko‘rish
                  </Button>
                  <Button
                    variant="outline"
                    className="h-10 rounded-full px-4 text-sm font-semibold"
                    disabled={!speaking}
                    onClick={stopSpeaking}
                  >
                    <Square className="size-4" aria-hidden="true" />
                    Gapirishni to‘xtatish
                  </Button>
                </div>

                <ToggleRow
                  id="hq-voice-announce"
                  label="Sahifa nomini aytish"
                  description="Sahifa almashganda yangi sahifa nomi aytiladi."
                  checked={settings.announcePages}
                  onChange={(checked) => update({ announcePages: checked })}
                />
                <ToggleRow
                  id="hq-voice-autoread"
                  label="Sahifani avtomatik o‘qish"
                  description="Yangi sahifa ochilganda matni ovoz bilan o‘qib beriladi."
                  checked={settings.autoRead}
                  onChange={(checked) => update({ autoRead: checked })}
                />
                <ToggleRow
                  id="hq-voice-handsfree"
                  label="Qo‘lsiz rejim"
                  description="Javobdan so‘ng mikrofon yana tinglashda davom etadi. «To‘xta» deb yoki mikrofonni bosib to‘xtatasiz."
                  checked={settings.handsFree}
                  onChange={(checked) => update({ handsFree: checked })}
                />
              </>
            )}

            {view === 'a11y' && (
              <>
                <div className="flex items-start justify-between gap-4 rounded-2xl border-2 border-primary/30 bg-lilac/60 px-4 py-4">
                  <div>
                    <label htmlFor="hq-a11y-mode" className="flex items-center gap-2 cursor-pointer font-display text-base font-semibold text-ink">
                      <Eye className="size-4 text-primary" aria-hidden="true" />
                      Maxsus imkoniyatlar rejimi
                    </label>
                    <p className="mt-1 text-xs font-semibold leading-relaxed text-muted-foreground">
                      Ko‘zi ojiz va ko‘rish qobiliyati past foydalanuvchilar uchun: matn o‘qiladi, shrift va kontrast kuchayadi.
                    </p>
                  </div>
                  <Switch id="hq-a11y-mode" checked={settings.a11y} onCheckedChange={(value) => setA11yMode(Boolean(value))} className="mt-0.5" />
                </div>

                <ToggleRow
                  id="hq-a11y-contrast"
                  label="Yuqori kontrast"
                  description="Matn, tugmalar va chegaralar aniqroq ko‘rinadi."
                  checked={settings.contrast}
                  onChange={(checked) => update({ contrast: checked })}
                />

                <div className="flex flex-col gap-2 rounded-2xl border border-border bg-background/60 px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="hq-a11y-font" className="text-sm font-bold text-ink">
                      Shrift va zoom
                    </label>
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-bold text-muted-foreground">
                      {Math.round(settings.fontScale * 100)}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => changeFontScale(settings.fontScale - 0.1)}
                      disabled={settings.fontScale <= 1}
                      aria-label="Shriftni kichiklashtirish"
                      className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-card text-sm font-bold text-ink disabled:opacity-40"
                    >
                      A−
                    </button>
                    <input
                      id="hq-a11y-font"
                      type="range"
                      min={1}
                      max={1.6}
                      step={0.05}
                      value={settings.fontScale}
                      onChange={(event) => changeFontScale(Number(event.target.value))}
                      className="h-2 w-full cursor-pointer accent-primary"
                    />
                    <button
                      type="button"
                      onClick={() => changeFontScale(settings.fontScale + 0.1)}
                      disabled={settings.fontScale >= 1.6}
                      aria-label="Shriftni kattalashtirish"
                      className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-card text-base font-bold text-ink disabled:opacity-40"
                    >
                      A+
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <Button className="h-11 w-full rounded-full px-4 text-sm font-semibold" onClick={readPage} disabled={reading}>
                    <Headphones className="size-4" aria-hidden="true" />
                    Sahifani o‘qib ber
                  </Button>
                  {(reading || speaking) && (
                    <Button variant="outline" className="h-11 w-full rounded-full px-4 text-sm font-semibold" onClick={stopSpeaking}>
                      <Square className="size-4" aria-hidden="true" />
                      To‘xtatish
                    </Button>
                  )}
                </div>

                <ul className="flex flex-col gap-1.5 rounded-2xl bg-muted px-4 py-3">
                  {[
                    'Sahifa matni va tugmalar ovoz bilan o‘qib beriladi',
                    'Barcha bo‘limlarga ovoz bilan o‘tish mumkin',
                    'Kuchaytirilgan kontrast, katta shrift va yorqin fokus',
                    'NVDA, VoiceOver va TalkBack uchun yorliqlar va jonli xabarlar',
                    'Alt+M — mikrofon, Esc — yopish yoki to‘xtatish',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2 text-xs font-semibold leading-relaxed text-foreground/85">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>

                <p className="flex items-start gap-2 text-xs font-semibold leading-relaxed text-muted-foreground">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  Shaxsiy ma’lumotlar (parollar, profil tafsilotlari) ovoz bilan o‘qilmaydi.
                </p>
              </>
            )}
          </>
        )}
      </div>
    </section>
  )
}
