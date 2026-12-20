'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Cloud,
  Database,
  HardDrive,
  History,
  Loader2,
  Plus,
  Save,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import { VideoDropzone } from '@/components/admin/video-dropzone'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { formatDateTime as formatDate } from '@/lib/format'
import { TOPICS, TOPIC_LABELS, TOPIC_TONE, type AuditEntry, type Episode, type Topic } from '@/lib/types'
import { cn } from '@/lib/utils'

type FormState = {
  title: string
  topic: Topic
  age_min: string
  age_max: string
  base_video_url: string
  choice_a_label: string
  choice_a_video_url: string
  choice_b_label: string
  choice_b_video_url: string
  pause_at_sec: string
  fair_option: 'A' | 'B'
  parent_questions: string[]
  home_task_text: string
  cover_image: string
  is_published: boolean
}

const EMPTY_FORM: FormState = {
  title: '',
  topic: 'HONESTY',
  age_min: '3',
  age_max: '7',
  base_video_url: '',
  choice_a_label: '',
  choice_a_video_url: '',
  choice_b_label: '',
  choice_b_video_url: '',
  pause_at_sec: '12',
  fair_option: 'A',
  parent_questions: ['', '', ''],
  home_task_text: '',
  cover_image: '',
  is_published: true,
}

function toForm(episode: Episode): FormState {
  let questions: string[] = []
  try {
    questions = JSON.parse(episode.parent_questions_json) as string[]
  } catch {
    questions = []
  }
  const padded = [questions[0] ?? '', questions[1] ?? '', questions[2] ?? '']
  return {
    title: episode.title,
    topic: episode.topic,
    age_min: String(episode.age_min),
    age_max: String(episode.age_max),
    base_video_url: episode.base_video_url ?? '',
    choice_a_label: episode.choice_a_label,
    choice_a_video_url: episode.choice_a_video_url ?? '',
    choice_b_label: episode.choice_b_label,
    choice_b_video_url: episode.choice_b_video_url ?? '',
    pause_at_sec: String(episode.pause_at_sec),
    fair_option: episode.fair_option,
    parent_questions: padded,
    home_task_text: episode.home_task_text ?? '',
    cover_image: episode.cover_image ?? '',
    is_published: episode.is_published === 1,
  }
}

const ACTION_LABELS: Record<string, string> = {
  CREATE: 'Yaratdi',
  UPDATE: 'Tahrirladi',
  DELETE: 'O‘chirdi',
  UPLOAD: 'Yukladi',
  SHARE: 'Ulashdi',
  DEMO_SEED: 'Demo to‘ldirdi',
}

export function AdminClient({
  episodes,
  audit,
  storage,
  bucket,
}: {
  episodes: Episode[]
  audit: AuditEntry[]
  storage: 'supabase' | 'local'
  bucket: string
}) {
  const router = useRouter()
  const [selectedId, setSelectedId] = useState<string | null>(episodes[0]?.id ?? null)
  const [form, setForm] = useState<FormState>(episodes[0] ? toForm(episodes[0]) : EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const selected = episodes.find((episode) => episode.id === selectedId) ?? null
  const isFirstEpisode = selected?.sort_order === 1

  function selectEpisode(episode: Episode) {
    setSelectedId(episode.id)
    setForm(toForm(episode))
    setError(null)
    setNotice(null)
    setConfirmDelete(false)
  }

  function startNew() {
    setSelectedId(null)
    setForm(EMPTY_FORM)
    setError(null)
    setNotice(null)
    setConfirmDelete(false)
  }

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function updateQuestion(index: number, value: string) {
    setForm((prev) => {
      const next = [...prev.parent_questions]
      next[index] = value
      return { ...prev, parent_questions: next }
    })
  }

  async function save(event: React.FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    setNotice(null)
    try {
      const payload = {
        title: form.title,
        topic: form.topic,
        age_min: Number(form.age_min),
        age_max: Number(form.age_max),
        base_video_url: form.base_video_url,
        choice_a_label: form.choice_a_label,
        choice_a_video_url: form.choice_a_video_url,
        choice_b_label: form.choice_b_label,
        choice_b_video_url: form.choice_b_video_url,
        pause_at_sec: Number(form.pause_at_sec),
        fair_option: form.fair_option,
        parent_questions: form.parent_questions,
        home_task_text: form.home_task_text,
        cover_image: form.cover_image,
        is_published: form.is_published,
      }
      const res = await fetch(selectedId ? `/api/episodes/${selectedId}` : '/api/episodes', {
        method: selectedId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Saqlanmadi. Maydonlarni tekshirib qayta urinib ko‘ring.')
        return
      }
      const saved = data.episode as Episode
      setSelectedId(saved.id)
      setForm(toForm(saved))
      setNotice(selectedId ? 'Epizod yangilandi.' : 'Yangi epizod qo‘shildi.')
      router.refresh()
    } catch {
      setError('Server bilan aloqa uzildi. Qayta urinib ko‘ring.')
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!selectedId) return
    setDeleting(true)
    setError(null)
    try {
      const res = await fetch(`/api/episodes/${selectedId}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'O‘chirilmadi.')
        return
      }
      const remaining = episodes.filter((episode) => episode.id !== selectedId)
      if (remaining[0]) {
        setSelectedId(remaining[0].id)
        setForm(toForm(remaining[0]))
      } else {
        startNew()
      }
      setConfirmDelete(false)
      setNotice('Epizod o‘chirildi.')
      router.refresh()
    } catch {
      setError('Server bilan aloqa uzildi.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-bold uppercase tracking-wide text-primary">Admin panel</p>
          <h1 className="mt-1 text-3xl font-semibold text-ink">Epizodlar va videolar</h1>
          <p className="mt-1.5 text-muted-foreground">
            Videoni sudrab tashlang — URL o‘zi to‘ladi. Kod yozish shart emas.
          </p>
        </div>
        <div
          className={cn(
            'flex w-fit items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-bold',
            storage === 'supabase'
              ? 'border-mint/60 bg-mint/20 text-mint-foreground'
              : 'border-sun/70 bg-sun/25 text-sun-foreground',
          )}
        >
          {storage === 'supabase' ? <Cloud className="size-4" aria-hidden="true" /> : <HardDrive className="size-4" aria-hidden="true" />}
          {storage === 'supabase' ? `Supabase Storage · ${bucket}` : `Lokal xotira · ${bucket} (Supabase ulanmagan)`}
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-semibold text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="flex items-start gap-2 rounded-2xl bg-mint/30 px-4 py-3 text-sm font-semibold text-mint-foreground">
          <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {notice}
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[300px_1fr]">
        <aside className="flex flex-col gap-3 lg:sticky lg:top-24">
          <Button onClick={startNew} variant="outline" className="h-11 w-full rounded-full border-2 font-semibold">
            <Plus className="size-4" aria-hidden="true" />
            Yangi epizod
          </Button>

          <ul className="flex flex-col gap-2">
            {episodes.map((episode) => {
              const active = episode.id === selectedId
              const videoCount = [episode.base_video_url, episode.choice_a_video_url, episode.choice_b_video_url].filter(Boolean).length
              return (
                <li key={episode.id}>
                  <button
                    type="button"
                    onClick={() => selectEpisode(episode)}
                    aria-current={active ? 'true' : undefined}
                    className={cn(
                      'w-full rounded-2xl border-2 p-4 text-left transition-all',
                      active ? 'border-primary bg-lilac' : 'border-border bg-card hover:border-primary/40',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wide text-primary">
                        {TOPIC_LABELS[episode.topic]}
                      </span>
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[11px] font-bold',
                          episode.is_published ? 'bg-mint/40 text-mint-foreground' : 'bg-muted text-muted-foreground',
                        )}
                      >
                        {episode.is_published ? 'Faol' : 'Qoralama'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-bold leading-snug text-ink">{episode.title}</p>
                    <div className="mt-2.5 flex items-center gap-1.5" aria-label={`${videoCount} ta video biriktirilgan`}>
                      {[episode.base_video_url, episode.choice_a_video_url, episode.choice_b_video_url].map((url, i) => (
                        <span
                          key={i}
                          className={cn('h-1.5 flex-1 rounded-full', url ? 'bg-primary' : 'bg-border')}
                          title={['Asosiy video', 'A tanlov videosi', 'B tanlov videosi'][i]}
                        />
                      ))}
                      <span className="ml-1 text-[11px] font-bold text-muted-foreground">{videoCount}/3 video</span>
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>
        </aside>

        <form onSubmit={save} className="flex flex-col gap-6 rounded-[2rem] border border-border bg-card p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-ink">
                {selected ? 'Epizodni tahrirlash' : 'Yangi epizod'}
              </h2>
              <p className="mt-1 text-sm font-semibold text-muted-foreground">
                {selected ? `“${selected.title}”` : 'Barcha maydonlarni to‘ldirib saqlang'}
              </p>
            </div>
            <label className="flex items-center gap-2.5 rounded-full bg-muted px-4 py-2 text-sm font-bold text-foreground">
              <Switch checked={form.is_published} onCheckedChange={(checked) => update('is_published', checked)} />
              {form.is_published ? 'Nashr qilingan' : 'Qoralama'}
            </label>
          </div>

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2 sm:col-span-2">
              <Label htmlFor="ep-title">Epizod nomi</Label>
              <Input
                id="ep-title"
                value={form.title}
                onChange={(e) => update('title', e.target.value)}
                placeholder="Masalan: Yo‘qolgan hamyon"
                className="h-11 rounded-xl"
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="ep-topic">Mavzu</Label>
              <select
                id="ep-topic"
                value={form.topic}
                onChange={(e) => update('topic', e.target.value as Topic)}
                className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm font-semibold text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {TOPICS.map((topic) => (
                  <option key={topic} value={topic}>
                    {TOPIC_LABELS[topic]}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="ep-pause">Pauza soniyasi</Label>
              <Input
                id="ep-pause"
                type="number"
                min={3}
                max={600}
                value={form.pause_at_sec}
                onChange={(e) => update('pause_at_sec', e.target.value)}
                className="h-11 rounded-xl"
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="ep-age-min">Eng kichik yosh</Label>
              <Input
                id="ep-age-min"
                type="number"
                min={3}
                max={7}
                value={form.age_min}
                onChange={(e) => update('age_min', e.target.value)}
                className="h-11 rounded-xl"
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="ep-age-max">Eng katta yosh</Label>
              <Input
                id="ep-age-max"
                type="number"
                min={3}
                max={7}
                value={form.age_max}
                onChange={(e) => update('age_max', e.target.value)}
                className="h-11 rounded-xl"
                required
              />
            </div>
          </section>

          <section className="rounded-[1.75rem] border-2 border-primary/20 bg-lilac/40 p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                <UploadCloud className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-lg font-semibold text-ink">Video yuklash</h3>
                <p className="mt-0.5 text-sm font-semibold text-muted-foreground">
                  Faylni sudrab tashlang yoki “Fayl tanlash” tugmasini bosing. Yuklanish foizi ko‘rinadi, tugagach URL
                  maydoni o‘zi to‘ladi.
                </p>
              </div>
            </div>

            {isFirstEpisode && (
              <p className="mt-4 rounded-2xl bg-card px-4 py-3 text-sm font-semibold text-foreground/85">
                Birinchi epizod uchun 3 ta video: <strong>Asosiy video</strong>, <strong>A tanlov videosi</strong> va{' '}
                <strong>B tanlov videosi</strong> — har birini o‘z maydoniga tashlang.
              </p>
            )}

            <div className="mt-5 grid gap-6 md:grid-cols-3">
              <VideoDropzone
                id="base-video"
                label="Asosiy video"
                hint="Asosiy sahna · MP4, WebM, MOV"
                kind="base"
                accent="primary"
                url={form.base_video_url}
                onUrlChange={(url) => update('base_video_url', url)}
              />
              <VideoDropzone
                id="choice-a-video"
                label="A tanlov videosi"
                hint="A tanlov natijasi · MP4, WebM, MOV"
                kind="choice-a"
                accent="mint"
                url={form.choice_a_video_url}
                onUrlChange={(url) => update('choice_a_video_url', url)}
              />
              <VideoDropzone
                id="choice-b-video"
                label="B tanlov videosi"
                hint="B tanlov natijasi · MP4, WebM, MOV"
                kind="choice-b"
                accent="sun"
                url={form.choice_b_video_url}
                onUrlChange={(url) => update('choice_b_video_url', url)}
              />
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="ep-a-label">A tanlov matni</Label>
              <Input
                id="ep-a-label"
                value={form.choice_a_label}
                onChange={(e) => update('choice_a_label', e.target.value)}
                placeholder="Hamyonni egasiga qaytaraman"
                className="h-11 rounded-xl"
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="ep-b-label">B tanlov matni</Label>
              <Input
                id="ep-b-label"
                value={form.choice_b_label}
                onChange={(e) => update('choice_b_label', e.target.value)}
                placeholder="Hamyonni olib qolaman"
                className="h-11 rounded-xl"
                required
              />
            </div>
            <fieldset className="sm:col-span-2">
              <legend className="mb-2 text-sm font-semibold text-foreground">Qaysi tanlov adolatli (halol)?</legend>
              <div className="flex gap-2">
                {(['A', 'B'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => update('fair_option', option)}
                    aria-pressed={form.fair_option === option}
                    className={cn(
                      'inline-flex h-11 items-center gap-2 rounded-full border-2 px-5 text-sm font-bold transition-all',
                      form.fair_option === option
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-card text-muted-foreground hover:border-primary/40',
                    )}
                  >
                    {form.fair_option === option && <CheckCircle2 className="size-4" aria-hidden="true" />}
                    {option} tanlov
                  </button>
                ))}
              </div>
            </fieldset>
          </section>

          <section className="grid gap-4">
            <h3 className="text-base font-semibold text-ink">Ota-ona uchun “Bugungi suhbat”</h3>
            {[0, 1, 2].map((index) => (
              <div key={index} className="flex flex-col gap-2">
                <Label htmlFor={`ep-q-${index}`}>{index + 1}-savol</Label>
                <Input
                  id={`ep-q-${index}`}
                  value={form.parent_questions[index] ?? ''}
                  onChange={(e) => updateQuestion(index, e.target.value)}
                  placeholder={
                    index === 0
                      ? 'Bugun kimdir narsasini yo‘qotib qo‘ysa, nima qilamiz?'
                      : index === 1
                        ? 'Sizning oilangizda halollik qanday o‘rgatiladi?'
                        : 'Farzandingiz bugun qanday halol ish qildi?'
                  }
                  className="h-11 rounded-xl"
                />
              </div>
            ))}
            <div className="flex flex-col gap-2">
              <Label htmlFor="ep-home-task">Uy vazifasi</Label>
              <Textarea
                id="ep-home-task"
                value={form.home_task_text}
                onChange={(e) => update('home_task_text', e.target.value)}
                placeholder="Uyda oilangiz bilan birga bajaring..."
                className="min-h-24 rounded-xl"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="ep-cover">
                Muqova rasmi URL <span className="font-normal text-muted-foreground">(ixtiyoriy)</span>
              </Label>
              <Input
                id="ep-cover"
                value={form.cover_image}
                onChange={(e) => update('cover_image', e.target.value)}
                placeholder="/images/ep-honesty.png"
                className="h-11 rounded-xl"
              />
            </div>
          </section>

          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
            <Button type="submit" disabled={saving} className="h-12 rounded-full px-7 text-base font-semibold">
              {saving ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Save className="size-5" aria-hidden="true" />}
              {selected ? 'O‘zgarishlarni saqlash' : 'Epizodni saqlash'}
            </Button>
            {selected && (
              <Button
                type="button"
                variant="ghost"
                className="h-12 rounded-full px-5 font-semibold"
                onClick={() => selectEpisode(selected)}
              >
                Bekor qilish
              </Button>
            )}
            {selected && (
              <div className="ml-auto">
                {confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-destructive">Ishonchingiz komilmi?</span>
                    <Button
                      type="button"
                      variant="destructive"
                      disabled={deleting}
                      onClick={remove}
                      className="h-11 rounded-full px-5 font-semibold"
                      data-voice="ha ochirish | ochirishni tasdiqlash"
                    >
                      {deleting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                      Ha, o‘chirish
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      className="h-11 rounded-full px-4 font-semibold"
                      onClick={() => setConfirmDelete(false)}
                      data-voice="yoq | bekor qilish"
                    >
                      Yo‘q
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="destructive"
                    className="h-11 rounded-full px-5 font-semibold"
                    onClick={() => setConfirmDelete(true)}
                    data-voice="ochirish | epizodni ochirish"
                    data-voice-confirm="self"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                    O‘chirish
                  </Button>
                )}
              </div>
            )}
          </div>
        </form>
      </div>

      <section className="rounded-[2rem] border border-border bg-card p-6">
        <div className="flex items-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-lilac text-primary">
            <History className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-ink">Audit jurnali</h2>
            <p className="text-sm font-semibold text-muted-foreground">Admin harakatlari avtomatik yozib boriladi</p>
          </div>
        </div>

        {audit.length > 0 ? (
          <ul className="mt-4 flex flex-col divide-y divide-border">
            {audit.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-sm">
                <span className="w-32 shrink-0 text-xs font-semibold text-muted-foreground">{formatDate(entry.created_at)}</span>
                <span className="rounded-full bg-lilac px-2.5 py-0.5 text-xs font-bold text-primary">
                  {ACTION_LABELS[entry.action] ?? entry.action}
                </span>
                <span className="font-bold text-ink">{entry.actor_name ?? 'Tizim'}</span>
                <span className="text-muted-foreground">{entry.entity}</span>
                {entry.details && <span className="min-w-0 flex-1 truncate text-muted-foreground">· {entry.details}</span>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 flex items-center gap-2 rounded-2xl bg-muted/70 px-4 py-5 text-sm font-semibold text-muted-foreground">
            <Database className="size-4" aria-hidden="true" />
            Hozircha yozuvlar yo‘q. Epizod qo‘shganingizda yoki video yuklaganingizda shu yerda paydo bo‘ladi.
          </p>
        )}
      </section>
    </div>
  )
}
