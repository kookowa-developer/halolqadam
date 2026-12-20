import { normalizeSpeech, scorePhraseMatch } from './normalize'

export interface DomCandidate {
  el: HTMLElement
  label: string
  phrases: string[]
  sensitive: boolean
  selfConfirm: boolean
}

const INTERACTIVE_SELECTOR =
  'button, a[href], [role="button"], [role="tab"], [role="menuitem"], [role="switch"], [role="checkbox"], [role="option"], summary, [data-voice]'

const FIELD_SELECTOR =
  'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]):not([type="file"]), textarea, select'

export function isVisible(el: HTMLElement): boolean {
  if (el.hidden) return false
  if (el.closest('[hidden], [inert], [aria-hidden="true"]')) return false
  const style = window.getComputedStyle(el)
  if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false
  const rect = el.getBoundingClientRect()
  return rect.width > 0 && rect.height > 0
}

function inViewport(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect()
  return rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth
}

function accessibleLabel(el: HTMLElement): string {
  const labelledBy = el.getAttribute('aria-labelledby')
  if (labelledBy) {
    const text = labelledBy
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent ?? '')
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
    if (text) return text
  }
  const aria = el.getAttribute('aria-label')
  if (aria?.trim()) return aria.replace(/\s+/g, ' ').trim()
  const inner = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim()
  if (inner) return inner
  const title = el.getAttribute('title')
  if (title?.trim()) return title.trim()
  if (el instanceof HTMLInputElement && el.labels?.length) {
    return el.labels[0].textContent?.replace(/\s+/g, ' ').trim() ?? ''
  }
  return el.getAttribute('placeholder') ?? ''
}

/** Words that mean a destructive or irreversible action and need confirmation first. */
export function isSensitiveLabel(label: string): boolean {
  const norm = normalizeSpeech(label)
  if (!norm) return false
  if (/^(ha|xa|yes)\b/.test(norm) || norm.includes('tasdiq')) return false
  // Sound toggles ("Ovozni o‘chirish") are reversible and never destructive.
  if (/^(ovoz|tovush|musiqa)/.test(norm)) return false
  return norm.split(' ').some((token) =>
    token.startsWith('ochir') || ['chiqish', 'chiqib', 'logout', 'delete', 'remove', 'destroy', 'reset', 'tozala'].includes(token),
  )
}

export function collectInteractive(): DomCandidate[] {
  if (typeof document === 'undefined') return []
  const nodes = Array.from(document.querySelectorAll<HTMLElement>(INTERACTIVE_SELECTOR))
  const out: DomCandidate[] = []
  for (const el of nodes) {
    if (el.closest('[data-voice-ui], [data-voice-skip]')) continue
    if ((el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true') continue
    if (!isVisible(el)) continue
    const label = accessibleLabel(el)
    const dataVoice = el.dataset.voice?.trim()
    const phrases = dataVoice
      ? dataVoice
          .split('|')
          .map((part) => part.trim())
          .filter(Boolean)
      : label
        ? [label]
        : []
    if (!phrases.length) continue
    out.push({
      el,
      label: label || phrases[0],
      phrases,
      sensitive: el.dataset.voiceSensitive === 'true' || isSensitiveLabel(label || phrases[0]),
      selfConfirm: el.dataset.voiceConfirm === 'self',
    })
  }
  return out
}

export type DomMatch =
  | { kind: 'single'; candidate: DomCandidate }
  | { kind: 'ambiguous'; options: DomCandidate[] }

export function matchDom(spokenNormalized: string, minScore = 80): DomMatch | null {
  if (!spokenNormalized) return null
  const candidates = collectInteractive()
  const scored: { c: DomCandidate; score: number }[] = []
  for (const candidate of candidates) {
    let best = 0
    for (const phrase of candidate.phrases) {
      best = Math.max(best, scorePhraseMatch(spokenNormalized, phrase))
    }
    if (best >= minScore) scored.push({ c: candidate, score: best })
  }
  if (!scored.length) return null
  scored.sort((a, b) => b.score - a.score)
  const topScore = scored[0].score
  let ties = scored.filter((entry) => entry.score === topScore)
  if (ties.length > 1) {
    const inView = ties.filter((entry) => inViewport(entry.c.el))
    if (inView.length === 1) return { kind: 'single', candidate: inView[0].c }
    if (inView.length > 1) ties = inView
  }
  if (ties.length === 1) return { kind: 'single', candidate: ties[0].c }
  const labels = new Set(ties.map((entry) => normalizeSpeech(entry.c.label)))
  if (labels.size === 1) {
    const hrefs = new Set(
      ties.map((entry) => (entry.c.el instanceof HTMLAnchorElement ? entry.c.el.getAttribute('href') : null)),
    )
    if (hrefs.size === 1) return { kind: 'single', candidate: ties[0].c }
  }
  return { kind: 'ambiguous', options: ties.slice(0, 4).map((entry) => entry.c) }
}

/** Readable blocks for "Bu sahifani o‘qib ber", in logical DOM order. */
export function buildReadableBlocks(): string[] {
  const root = document.querySelector('main') || document.body
  const selector =
    'h1, h2, h3, h4, p, li, summary, blockquote, figcaption, dt, dd, th, td, button, a[href], [role="tab"]'
  const nodes = Array.from(root.querySelectorAll<HTMLElement>(selector))
  const blocks: string[] = []
  let last = ''
  let totalLength = 0
  for (const el of nodes) {
    if (el.closest('[data-voice-ui], [data-voice-skip]')) continue
    if (el.getAttribute('aria-hidden') === 'true' || el.closest('[aria-hidden="true"]')) continue
    if (!isVisible(el)) continue
    if ((['LI', 'A', 'BUTTON'].includes(el.tagName) || el.getAttribute('role') === 'tab') && el.querySelector('h1, h2, h3, h4, p')) {
      continue
    }
    let text = accessibleLabel(el)
    if (!text || text.length < 2) continue
    if (text.length > 240) text = `${text.slice(0, 237)}…`
    if (el.tagName === 'BUTTON' || el.getAttribute('role') === 'tab') text = `Tugma: ${text}`
    else if (el.tagName === 'A') text = `Havola: ${text}`
    else if (/^H[1-4]$/.test(el.tagName)) text = `Sarlavha: ${text}`
    if (text === last) continue
    last = text
    blocks.push(text)
    totalLength += text.length + 1
    if (totalLength > 4500 || blocks.length >= 90) break
  }
  return blocks
}

// ── Form helpers ──────────────────────────────────────────────────────────

export function visibleFields(): HTMLElement[] {
  if (typeof document === 'undefined') return []
  return Array.from(document.querySelectorAll<HTMLElement>(FIELD_SELECTOR)).filter(
    (el) => !(el as HTMLInputElement).disabled && !el.closest('[data-voice-ui]') && isVisible(el),
  )
}

export function fieldLabel(el: HTMLElement): string {
  const id = el.getAttribute('id')
  if (id) {
    const label = document.querySelector<HTMLLabelElement>(`label[for="${CSS.escape(id)}"]`)
    const text = label?.textContent?.replace(/\s+/g, ' ').trim()
    if (text) return text
  }
  const wrapping = el.closest('label')
  if (wrapping?.textContent?.trim()) return wrapping.textContent.replace(/\s+/g, ' ').trim()
  return accessibleLabel(el) || el.getAttribute('name') || 'Maydon'
}

export function focusField(el: HTMLElement) {
  el.scrollIntoView({ block: 'center', behavior: 'smooth' })
  el.focus({ preventScroll: true })
}

export function activeField(): HTMLElement | null {
  const active = document.activeElement
  if (active instanceof HTMLElement && active.matches(FIELD_SELECTOR)) return active
  return null
}

export function nextFieldAfter(current: HTMLElement | null): { el: HTMLElement; isSubmit: boolean } | null {
  const fields = visibleFields()
  if (!fields.length) return null
  const index = current ? fields.indexOf(current) : -1
  if (index + 1 < fields.length) return { el: fields[index + 1], isSubmit: false }
  if (index === -1) return { el: fields[0], isSubmit: false }
  const form = current?.closest('form')
  const submit = form?.querySelector<HTMLElement>('button[type="submit"], input[type="submit"]')
  if (submit && isVisible(submit)) return { el: submit, isSubmit: true }
  return null
}

export function findFieldByLabel(name: string): HTMLElement | null {
  const norm = normalizeSpeech(name)
  if (!norm) return null
  const fields = visibleFields()
  const exact = fields.find((field) => normalizeSpeech(fieldLabel(field)) === norm)
  if (exact) return exact
  return (
    fields.find((field) => {
      const label = normalizeSpeech(fieldLabel(field))
      return label.includes(norm) || norm.includes(label)
    }) ?? null
  )
}

/** Set a controlled React input/textarea/select value the way a user would. */
export function setFieldValue(el: HTMLElement, value: string): boolean {
  if (el instanceof HTMLSelectElement) {
    const norm = normalizeSpeech(value)
    const option = Array.from(el.options).find(
      (opt) => normalizeSpeech(opt.text) === norm || normalizeSpeech(opt.value) === norm || normalizeSpeech(opt.text).includes(norm),
    )
    if (!option) return false
    el.value = option.value
    el.dispatchEvent(new Event('change', { bubbles: true }))
    return true
  }
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set
    setter?.call(el, value)
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
    return true
  }
  return false
}

export function clearField(el: HTMLElement): boolean {
  if (el instanceof HTMLSelectElement) return false
  return setFieldValue(el, '')
}

export function findMenuToggle(): HTMLElement | null {
  const explicit = document.querySelector<HTMLElement>('[data-voice-menu-toggle]')
  if (explicit && isVisible(explicit)) return explicit
  const buttons = Array.from(document.querySelectorAll<HTMLElement>('button, [role="button"]'))
  return (
    buttons.find((el) => isVisible(el) && /menyu|menu/i.test(el.getAttribute('aria-label') ?? el.textContent ?? '')) ??
    null
  )
}

/** Next meaningful section on the current page, used by "Keyingi bo‘limga o‘t". */
export function nextSectionHeading(): { el: HTMLElement; title: string } | null {
  const root = document.querySelector('main') || document.body
  const headings = Array.from(root.querySelectorAll<HTMLElement>('h1, h2, h3')).filter(
    (el) => !el.closest('[data-voice-ui]') && isVisible(el),
  )
  const threshold = window.scrollY + 120
  const next = headings.find((el) => el.getBoundingClientRect().top + window.scrollY > threshold)
  if (!next) return null
  return { el: next, title: (next.innerText || next.textContent || '').replace(/\s+/g, ' ').trim() }
}
