import { clean, type ActivityDef } from '../types.ts'

export interface GuessConfig { question: string; unit: string }
export interface GuessState { guesses: Record<string, number>; answer: number | null }
export interface GuessBin { from: number; to: number; count: number }
export interface GuessView { total: number; mean: number | null; median: number | null; bins: GuessBin[]; answer: number | null; mine: number | null }
export type GuessAction = { type: 'guess'; value: number }
export type GuessHostAction = { type: 'answer'; value: number | null }

const LIMIT = 1e12
const MAX_BINS = 12

export const guess: ActivityDef<GuessConfig, GuessState, GuessView, GuessAction> = {
  type: 'guess',
  parseConfig(raw: any) {
    return { question: clean(raw?.question, 140) || 'Take a guess', unit: clean(raw?.unit, 12) }
  },
  init: () => ({ guesses: {}, answer: null }),
  reduce(state, action, userId) {
    const v = (action as any)?.value
    if ((action as any)?.type !== 'guess' || typeof v !== 'number' || !Number.isFinite(v) || Math.abs(v) > LIMIT) return state
    if (state.guesses[userId] === v) return state
    return { ...state, guesses: { ...state.guesses, [userId]: v } }
  },
  hostReduce(state, action: GuessHostAction) {
    if (action?.type !== 'answer') return state
    const v = action.value
    if (v === null) return state.answer === null ? state : { ...state, answer: null }
    if (typeof v !== 'number' || !Number.isFinite(v) || Math.abs(v) > LIMIT) return state
    return { ...state, answer: v }
  },
  project(state, userId) {
    const vals = Object.values(state.guesses).sort((a, b) => a - b)
    const n = vals.length
    const mine = userId ? (state.guesses[userId] ?? null) : null
    if (!n) return { total: 0, mean: null, median: null, bins: [], answer: state.answer, mine }
    const mean = vals.reduce((a, b) => a + b, 0) / n
    const median = n % 2 ? vals[(n - 1) >> 1] : (vals[n / 2 - 1] + vals[n / 2]) / 2
    let lo = vals[0], hi = vals[n - 1]
    if (state.answer !== null) { lo = Math.min(lo, state.answer); hi = Math.max(hi, state.answer) }
    const k = lo === hi ? 1 : Math.min(MAX_BINS, Math.max(5, Math.ceil(Math.sqrt(n)) + 2))
    const w = (hi - lo) / k
    const bins: GuessBin[] = Array.from({ length: k }, (_, i) => ({ from: lo + i * w, to: lo + (i + 1) * w, count: 0 }))
    const idx = (v: number) => (k === 1 ? 0 : Math.min(k - 1, Math.floor((v - lo) / w)))
    for (const v of vals) bins[idx(v)].count++
    return { total: n, mean, median, bins, answer: state.answer, mine }
  },
}
