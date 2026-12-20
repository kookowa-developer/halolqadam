import { NextResponse } from 'next/server'
import { listEpisodes } from '@/lib/queries'
import { normalizeSpeech } from '@/lib/voice/normalize'
import { SITE_PAGES, type SearchResult } from '@/lib/voice/site'
import { TOPIC_LABELS } from '@/lib/types'

export const dynamic = 'force-dynamic'

function matches(queryTokens: string[], haystack: string): boolean {
  const normalized = normalizeSpeech(haystack)
  if (!normalized) return false
  return queryTokens.every((token) => normalized.includes(token))
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const raw = (searchParams.get('q') ?? '').slice(0, 80)
  const query = normalizeSpeech(raw)
  const tokens = query.split(' ').filter((token) => token.length > 1)
  if (!query || tokens.length === 0) {
    return NextResponse.json({ results: [] as SearchResult[] })
  }

  const results: (SearchResult & { rank: number })[] = []

  for (const page of SITE_PAGES) {
    const haystack = [page.name, page.description, ...page.keywords].join(' ')
    if (matches(tokens, haystack)) {
      const rank = normalizeSpeech(page.name).startsWith(query) ? 0 : 1
      results.push({
        id: `page:${page.path}`,
        kind: 'page',
        title: page.name,
        subtitle: page.description,
        href: page.path,
        rank,
      })
    }
  }

  for (const episode of listEpisodes(true)) {
    const haystack = [episode.title, TOPIC_LABELS[episode.topic], episode.home_task_text].join(' ')
    if (matches(tokens, haystack)) {
      const rank = normalizeSpeech(episode.title).includes(query) ? 2 : 3
      results.push({
        id: `episode:${episode.id}`,
        kind: 'episode',
        title: episode.title,
        subtitle: `${TOPIC_LABELS[episode.topic]} · ${episode.age_min}–${episode.age_max} yosh`,
        href: `/play?episode=${encodeURIComponent(episode.id)}`,
        rank,
      })
    }
  }

  results.sort((a, b) => a.rank - b.rank)
  return NextResponse.json({ results: results.slice(0, 8).map(({ rank: _rank, ...rest }) => rest) })
}
