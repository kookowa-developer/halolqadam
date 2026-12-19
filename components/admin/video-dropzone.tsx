'use client'

import { useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, CloudUpload, Film, Loader2, Music, RefreshCw, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

const ACCENTS = {
  primary: { ring: 'border-primary/40 bg-lilac/60', icon: 'bg-primary text-primary-foreground', bar: 'bg-primary' },
  mint: { ring: 'border-mint/60 bg-mint/15', icon: 'bg-mint text-mint-foreground', bar: 'bg-mint' },
  sun: { ring: 'border-sun/70 bg-sun/20', icon: 'bg-sun text-sun-foreground', bar: 'bg-sun' },
} as const

function isAudioUrl(url: string) {
  return /\.(mp3|wav|m4a|ogg)(\?|$)/i.test(url)
}

export function VideoDropzone({
  id,
  label,
  hint,
  url,
  onUrlChange,
  kind,
  accent = 'primary',
}: {
  id: string
  label: string
  hint: string
  url: string
  onUrlChange: (url: string) => void
  kind: string
  accent?: keyof typeof ACCENTS
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const tone = ACCENTS[accent]

  function upload(file: File) {
    setError(null)
    if (!file.type.startsWith('video/') && !file.type.startsWith('audio/')) {
      setError('Faqat video yoki audio fayl tanlang (masalan, MP4, WebM, MOV, MP3).')
      return
    }
    setUploading(true)
    setProgress(0)
    setFileName(file.name)

    const form = new FormData()
    form.append('file', file)
    form.append('kind', kind)

    const xhr = new XMLHttpRequest()
    xhr.open('POST', '/api/upload')
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) setProgress(Math.round((event.loaded / event.total) * 100))
    }
    xhr.onload = () => {
      setUploading(false)
      try {
        const data = JSON.parse(xhr.responseText) as { url?: string; error?: string }
        if (xhr.status >= 200 && xhr.status < 300 && data.url) {
          setProgress(100)
          onUrlChange(data.url)
        } else {
          setError(data.error ?? 'Yuklashda xatolik yuz berdi.')
        }
      } catch {
        setError('Server javobi noto‘g‘ri. Qayta urinib ko‘ring.')
      }
    }
    xhr.onerror = () => {
      setUploading(false)
      setError('Internet aloqasi uzildi. Faylni qayta yuklab ko‘ring.')
    }
    xhr.send(form)
  }

  function handleFiles(files: FileList | null) {
    const file = files?.[0]
    if (file) upload(file)
  }

  function clear() {
    onUrlChange('')
    setFileName(null)
    setProgress(0)
    setError(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  const hasUrl = url.trim().length > 0
  const audio = hasUrl && isAudioUrl(url)

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={`${id}-url`} className="text-base font-bold text-ink">
          {label}
        </Label>
        {hasUrl && !uploading && (
          <span className="inline-flex items-center gap-1 rounded-full bg-mint/30 px-2.5 py-0.5 text-xs font-bold text-mint-foreground">
            <CheckCircle2 className="size-3.5" aria-hidden="true" />
            Biriktirilgan
          </span>
        )}
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          handleFiles(event.dataTransfer.files)
        }}
        className={cn(
          'relative flex flex-col items-center justify-center gap-2 rounded-[1.5rem] border-2 border-dashed px-4 py-6 text-center transition-all',
          dragging ? 'scale-[1.01] border-primary bg-lilac' : tone.ring,
        )}
      >
        <input
          ref={inputRef}
          id={`${id}-file`}
          type="file"
          accept="video/*,audio/*"
          className="sr-only"
          onChange={(event) => handleFiles(event.target.files)}
        />

        {uploading ? (
          <>
            <Loader2 className="size-8 animate-spin text-primary" aria-hidden="true" />
            <p className="text-sm font-bold text-ink">Yuklanmoqda... {progress}%</p>
            <div className="h-2.5 w-full max-w-xs overflow-hidden rounded-full bg-card">
              <div className={cn('h-full rounded-full transition-all', tone.bar)} style={{ width: `${progress}%` }} />
            </div>
            <p className="max-w-full truncate text-xs font-semibold text-muted-foreground">{fileName}</p>
          </>
        ) : hasUrl ? (
          <>
            <div className="flex items-center gap-3">
              <span className={cn('flex size-12 items-center justify-center rounded-2xl', tone.icon)}>
                {audio ? <Music className="size-6" aria-hidden="true" /> : <Film className="size-6" aria-hidden="true" />}
              </span>
              <div className="min-w-0 text-left">
                <p className="max-w-[220px] truncate text-sm font-bold text-ink">{fileName ?? 'Video biriktirilgan'}</p>
                <p className="text-xs font-semibold text-muted-foreground">URL maydoni avtomatik to‘ldirildi</p>
              </div>
            </div>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full bg-card px-3.5 py-1.5 text-xs font-bold text-foreground shadow-sm transition-colors hover:text-primary"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Boshqa fayl
              </button>
              <button
                type="button"
                onClick={clear}
                className="inline-flex items-center gap-1.5 rounded-full bg-card px-3.5 py-1.5 text-xs font-bold text-muted-foreground shadow-sm transition-colors hover:text-destructive"
              >
                <X className="size-3.5" aria-hidden="true" />
                Olib tashlash
              </button>
            </div>
          </>
        ) : (
          <>
            <span className={cn('flex size-12 items-center justify-center rounded-2xl', tone.icon)}>
              <CloudUpload className="size-6" aria-hidden="true" />
            </span>
            <p className="text-sm font-bold text-ink">Faylni shu yerga sudrab tashlang</p>
            <p className="text-xs font-semibold text-muted-foreground">{hint}</p>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="mt-1 inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
            >
              <CloudUpload className="size-4" aria-hidden="true" />
              Fayl tanlash
            </button>
          </>
        )}
      </div>

      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}-url`} className="text-xs font-semibold text-muted-foreground">
          Video URL (avtomatik to‘ladi yoki qo‘lda kiritasiz)
        </Label>
        <Input
          id={`${id}-url`}
          value={url}
          onChange={(event) => onUrlChange(event.target.value)}
          placeholder="Yuklangach URL shu yerga yoziladi"
          className="h-10 rounded-xl bg-muted/50 text-sm"
        />
      </div>
    </div>
  )
}
