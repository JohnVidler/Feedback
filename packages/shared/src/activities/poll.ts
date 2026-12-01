import { clean, type ActivityDef } from '../types.ts'

export interface PollConfig { question: string; options: string[]; chart: 'bar' | 'pie' }
export interface PollState { votes: Record<string, number> }
export interface PollView { counts: number[]; total: number; mine: number | null }
export type PollAction = { type: 'vote'; option: number }

export const poll: ActivityDef<PollConfig, PollState, PollView, PollAction> = {
  type: 'poll',
  parseConfig(raw: any) {
    const options = (Array.isArray(raw?.options) ? raw.options : []).map((o: unknown) => clean(o, 60)).filter(Boolean).slice(0, 8)
    if (options.length < 2) throw new Error('Need at least two options')
    return { question: clean(raw?.question, 140) || 'Vote', options, chart: raw?.chart === 'pie' ? 'pie' : 'bar' }
  },
  init: () => ({ votes: {} }),
  reduce(state, action, userId, config) {
    if (action?.type !== 'vote' || !Number.isInteger(action.option)) return state
    if (action.option < 0 || action.option >= config.options.length) return state
    if (state.votes[userId] === action.option) return state // one vote each; may be changed
    return { votes: { ...state.votes, [userId]: action.option } }
  },
  project(state, userId, config) {
    const counts = config.options.map(() => 0)
    for (const o of Object.values(state.votes)) counts[o]++
    return { counts, total: Object.keys(state.votes).length, mine: userId ? (state.votes[userId] ?? null) : null }
  },
}
