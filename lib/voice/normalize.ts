// Uzbek Latin is the primary language. Cyrillic input is transliterated so
// the same command patterns work for O‘zbek Cyrillic, Russian, and English.

const CYRILLIC_MAP: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  ғ: 'g',
  д: 'd',
  е: 'e',
  ё: 'yo',
  ж: 'j',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  қ: 'q',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ў: 'o',
  ф: 'f',
  х: 'x',
  ҳ: 'h',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'sh',
  ъ: '',
  ы: 'i',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
}

/** Words that carry no action on their own. Used only for fuzzy matching, never shown. */
export const FILLER_WORDS = new Set([
  'iltimos',
  'menga',
  'men',
  'sen',
  'siz',
  'bu',
  'shu',
  'bir',
  'deb',
  'qilib',
  'qil',
  'qiling',
  'qilish',
  'och',
  'oching',
  'ochish',
  'bos',
  'bosing',
  'bosish',
  'tugma',
  'tugmani',
  'tugmasi',
  'kerak',
  'hozir',
  'tez',
  'endi',
  'xohlayman',
  'istayman',
  'please',
  'the',
  'an',
  'to',
  'ni',
  'ga',
  'da',
  'dan',
  'uchun',
  'bilan',
  'va',
  'yoki',
  'ham',
  'ha',
  'mayli',
  'boladi',
  'boldi',
  'ok',
  'mumkin',
  'mumkinmi',
  'shuni',
  'narsa',
  'narsani',
  'ber',
  'bering',
  'berish',
  'ayt',
  'ayting',
  'aytish',
  'soz',
  'sozlang',
  'qani',
  'marhamat',
  'salom',
  'assalom',
  'rahmat',
])

/** Lowercase, transliterate Cyrillic, drop apostrophes/punctuation, collapse spaces. */
export function normalizeSpeech(input: string): string {
  if (!input) return ''
  let transliterated = ''
  for (const ch of input.toLowerCase()) {
    transliterated += CYRILLIC_MAP[ch] ?? ch
  }
  return transliterated
    .replace(/[‘’ʻʼ`´'′]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function words(normalized: string): string[] {
  return normalized ? normalized.split(' ').filter(Boolean) : []
}

export function contentWords(tokens: string[]): string[] {
  return tokens.filter((token) => token && !FILLER_WORDS.has(token))
}

function editDistanceAtMostOne(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  let j = 0
  let edits = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i += 1
      j += 1
      continue
    }
    edits += 1
    if (edits > 1) return false
    if (a.length > b.length) i += 1
    else if (b.length > a.length) j += 1
    else {
      i += 1
      j += 1
    }
  }
  return true
}

/**
 * Loose token comparison that handles Uzbek suffixes:
 * "navbat" ~ "navbatni", "ochirish" ~ "ochir", "saqlash" ~ "saqlab".
 */
export function tokenEquals(a: string, b: string): boolean {
  if (!a || !b) return false
  if (a === b) return true
  if (a.length === 1 || b.length === 1) return false
  const min = Math.min(a.length, b.length)
  if (min >= 4 && (a.startsWith(b) || b.startsWith(a))) return true
  if (min >= 6 && editDistanceAtMostOne(a, b)) return true
  return false
}

export function hasToken(haystack: string[], needle: string): boolean {
  return haystack.some((token) => tokenEquals(token, needle))
}

export function hasAllTokens(haystack: string[], needles: string[]): boolean {
  return needles.every((needle) => hasToken(haystack, needle))
}

/**
 * Score how well a spoken command matches a phrase (a button label or a
 * registered command). Returns 0 when it does not match at all.
 */
export function scorePhraseMatch(spokenNormalized: string, phrase: string): number {
  const phraseNormalized = normalizeSpeech(phrase)
  if (!spokenNormalized || !phraseNormalized) return 0
  if (spokenNormalized === phraseNormalized) return 140

  const spokenTokens = words(spokenNormalized)
  const phraseTokens = words(phraseNormalized)
  const spokenContent = contentWords(spokenTokens)
  const phraseContent = contentWords(phraseTokens)

  // User said the meaningful part of the phrase: "admin" → "Admin panel".
  if (spokenContent.length > 0 && hasAllTokens(phraseTokens, spokenContent)) {
    return 100 + spokenContent.length + (phraseContent.length === 0 ? 0 : 1)
  }
  // User said the phrase including filler words: "saqlab qoyish" ~ "Saqlash".
  if (spokenTokens.length > 0 && hasAllTokens(phraseTokens, spokenTokens)) {
    return 80 + spokenTokens.length
  }
  // User said a full sentence containing every meaningful word of the phrase.
  if (phraseContent.length > 0 && phraseContent.length <= 8 && hasAllTokens(spokenTokens, phraseContent)) {
    return 60 + phraseContent.length
  }
  return 0
}

/** Common commands that stop the assistant. */
export const STOP_PATTERN = /^(toxta|toxtang|toxtating|jim bol|jim|bas|bas bol|stop|shut up|тихо|хватит)$|\b(toxta|toxtating)\b/
