import { textField } from './questionHistory.ts'

/** The host's question/prompt text for an activity config, if it has one. */
export function questionOf(config: unknown): string | null {
  const f = textField(config)
  const v = f && (config as Record<string, unknown>)[f]
  return typeof v === 'string' && v ? v : null
}

/** Total responses so far, read off an activity's view (shapes differ per type); null if it has no meaningful count. */
export function responseTotal(type: string, view: any): number | null {
  if (!view) return null
  switch (type) {
    case 'poll': case 'dots': case 'mood': case 'rating': case 'guess': case 'slider': case 'matrix': case 'wordcloud': return view.total ?? null
    case 'ideas': return view.voters ?? null
    case 'answers': return view.items?.length ?? null
    case 'emoji': return view.emojis?.reduce((a: number, e: { count: number }) => a + e.count, 0) ?? null
    case 'sketch': return view.placed ?? null
    default: return null
  }
}
