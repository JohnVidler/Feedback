import { clean, type ActivityDef } from '../types.ts'

export type RatingScale = '0-10' | 'stars' | 'faces' | 'likert' | 'nps'
export interface RatingConfig { question: string; scale: RatingScale }
export interface RatingState { votes: Record<string, number> }
export interface RatingView { counts: number[]; total: number; average: number | null; mine: number | null; nps: number | null }
export type RatingAction = { type: 'rate'; value: number }

/** Lowest and highest value of each scale. */
export const RATING_RANGE: Record<RatingScale, [number, number]> = {
  '0-10': [0, 10], stars: [1, 5], faces: [1, 3], likert: [1, 7], nps: [0, 10],
}
const SCALES = Object.keys(RATING_RANGE) as RatingScale[]

export const rating: ActivityDef<RatingConfig, RatingState, RatingView, RatingAction> = {
  type: 'rating',
  parseConfig(raw: any) {
    const scale = SCALES.includes(raw?.scale) ? (raw.scale as RatingScale) : 'stars'
    return { question: clean(raw?.question, 140) || 'How would you rate this?', scale }
  },
  init: () => ({ votes: {} }),
  reduce(state, action, userId, config) {
    if (action?.type !== 'rate' || !Number.isInteger(action.value)) return state
    const [lo, hi] = RATING_RANGE[config.scale]
    if (action.value < lo || action.value > hi) return state
    if (state.votes[userId] === action.value) return state
    return { votes: { ...state.votes, [userId]: action.value } }
  },
  project(state, userId, config) {
    const [lo, hi] = RATING_RANGE[config.scale]
    const counts = Array.from({ length: hi - lo + 1 }, () => 0)
    let sum = 0
    const vals = Object.values(state.votes)
    for (const v of vals) { counts[v - lo]++; sum += v }
    const total = vals.length
    let nps: number | null = null
    if (config.scale === 'nps' && total) {
      const pro = vals.filter((v) => v >= 9).length, det = vals.filter((v) => v <= 6).length
      nps = Math.round(((pro - det) / total) * 100)
    }
    return { counts, total, average: total ? sum / total : null, mine: userId ? (state.votes[userId] ?? null) : null, nps }
  },
}
