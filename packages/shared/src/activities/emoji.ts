import { clean, type ActivityDef } from '../types.ts'

export interface EmojiConfig { prompt: string }
export interface EmojiState { counts: Record<string, number>; sent: Record<string, number>; last: Record<string, number> }
export interface EmojiView { emojis: { emoji: string; count: number }[]; mine: number; max: number }
export type EmojiAction = { type: 'send'; emoji: string }

export const EMOJI_MAX_PER_USER = 30
export const EMOJI_MIN_GAP_MS = 300
const MAX_DISTINCT = 60

// One emoji grapheme: pictographic (with modifiers/ZWJ/variation), flag, or keycap. Plain digits/letters never match.
const EMOJI_RE = /^(?:\p{RI}{2}|[0-9#*]️?⃣|\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})?(?:‍\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})?)*)$/u

/** Returns the single emoji in `s` (after trimming), or null if it is not exactly one emoji. */
export function parseEmoji(s: unknown): string | null {
  if (typeof s !== 'string') return null
  const t = s.trim()
  if (!t || t.length > 32) return null
  const seg = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(t)]
  if (seg.length !== 1 || !EMOJI_RE.test(seg[0].segment)) return null
  return seg[0].segment
}

export const emoji: ActivityDef<EmojiConfig, EmojiState, EmojiView, EmojiAction> = {
  type: 'emoji',
  parseConfig: (raw: any) => ({ prompt: clean(raw?.prompt, 140) || 'Send an emoji!' }),
  // No `texts` hook: only validated emoji ever reach state, so there is no free text to vet.
  init: () => ({ counts: {}, sent: {}, last: {} }),
  reduce(state, action, userId) {
    if (action?.type !== 'send') return state
    const e = parseEmoji(action.emoji)
    if (!e) return state
    if ((state.sent[userId] ?? 0) >= EMOJI_MAX_PER_USER) return state
    const now = Date.now()
    if (now - (state.last[userId] ?? 0) < EMOJI_MIN_GAP_MS) return state
    if (state.counts[e] === undefined && Object.keys(state.counts).length >= MAX_DISTINCT) return state
    return {
      counts: { ...state.counts, [e]: (state.counts[e] ?? 0) + 1 },
      sent: { ...state.sent, [userId]: (state.sent[userId] ?? 0) + 1 },
      last: { ...state.last, [userId]: now },
    }
  },
  project(state, userId) {
    const emojis = Object.entries(state.counts).map(([emoji, count]) => ({ emoji, count })).sort((a, b) => b.count - a.count)
    return { emojis, mine: userId ? (state.sent[userId] ?? 0) : 0, max: EMOJI_MAX_PER_USER }
  },
}
