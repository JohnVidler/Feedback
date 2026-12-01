import { clean, type ActivityDef } from '../types.ts'

export interface PollConfig { question: string; options: string[]; chart: 'bar' | 'pie'; maxVotes: number }
export interface PollState { votes: Record<string, number[]> }
export interface PollView { counts: number[]; total: number; mine: number[] }
export type PollAction = { type: 'vote'; option: number }

export const poll: ActivityDef<PollConfig, PollState, PollView, PollAction> = {
  type: 'poll',
  parseConfig(raw: any) {
    const options = (Array.isArray(raw?.options) ? raw.options : []).map((o: unknown) => clean(o, 60)).filter(Boolean).slice(0, 8)
    if (options.length < 2) throw new Error('Need at least two options')
    return { question: clean(raw?.question, 140) || 'Vote', options, chart: raw?.chart === 'pie' ? 'pie' : 'bar', maxVotes: Math.min(options.length, Math.max(1, Math.floor(Number(raw?.maxVotes)) || 1)) }
  },
  init: () => ({ votes: {} }),
  reduce(state, action, userId, config) {
    if (action?.type !== 'vote' || !Number.isInteger(action.option)) return state
    if (action.option < 0 || action.option >= config.options.length) return state
    const mine = state.votes[userId] ?? []
    let next: number[]
    if (config.maxVotes <= 1) {
      if (mine.length === 1 && mine[0] === action.option) return state // one vote each; may be changed
      next = [action.option]
    } else if (mine.includes(action.option)) {
      next = mine.filter((o) => o !== action.option) // tap again to withdraw
    } else {
      if (mine.length >= config.maxVotes) return state
      next = [...mine, action.option]
    }
    return { votes: { ...state.votes, [userId]: next } }
  },
  project(state, userId, config) {
    const counts = config.options.map(() => 0)
    for (const os of Object.values(state.votes)) for (const o of os) counts[o]++
    return { counts, total: counts.reduce((a, b) => a + b, 0), mine: userId ? (state.votes[userId] ?? []) : [] }
  },
}
