import { clean, type ActivityDef } from '../types.ts'

/** Mood values: 0 = negative, 1 = neutral (traffic mode only), 2 = positive. */
export type MoodValue = 0 | 1 | 2
export interface MoodConfig { question: string; mode: 'traffic' | 'thumbs' }
export interface MoodState { votes: Record<string, MoodValue> }
export interface MoodView { counts: [number, number, number]; total: number; mine: MoodValue | null }
export type MoodAction = { type: 'vote'; value: MoodValue }

export const mood: ActivityDef<MoodConfig, MoodState, MoodView, MoodAction> = {
  type: 'mood',
  parseConfig(raw: any) {
    return { question: clean(raw?.question, 140) || 'How are you feeling?', mode: raw?.mode === 'thumbs' ? 'thumbs' : 'traffic' }
  },
  init: () => ({ votes: {} }),
  reduce(state, action, userId, config) {
    if (action?.type !== 'vote' || (action.value !== 0 && action.value !== 1 && action.value !== 2)) return state
    if (config.mode === 'thumbs' && action.value === 1) return state
    if (state.votes[userId] === action.value) return state // one vote each; may be changed
    return { votes: { ...state.votes, [userId]: action.value } }
  },
  project(state, userId) {
    const counts: [number, number, number] = [0, 0, 0]
    for (const v of Object.values(state.votes)) counts[v]++
    return { counts, total: Object.keys(state.votes).length, mine: userId ? (state.votes[userId] ?? null) : null }
  },
}
