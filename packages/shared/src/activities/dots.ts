import { clean, type ActivityDef } from '../types.ts'

export interface DotsConfig { question: string; options: string[]; dots: number }
export interface DotsState { alloc: Record<string, number[]> }
export interface DotsView { counts: number[]; total: number; mine: number[] }
export type DotsAction = { type: 'add' | 'remove'; option: number }

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)

export const dots: ActivityDef<DotsConfig, DotsState, DotsView, DotsAction> = {
  type: 'dots',
  parseConfig(raw: any) {
    const options = (Array.isArray(raw?.options) ? raw.options : []).map((o: unknown) => clean(o, 60)).filter(Boolean).slice(0, 8)
    if (options.length < 2) throw new Error('Need at least two options')
    const n = Math.floor(Number(raw?.dots))
    return { question: clean(raw?.question, 140) || 'Place your dots', options, dots: Math.min(20, Math.max(1, Number.isFinite(n) && n > 0 ? n : 5)) }
  },
  init: () => ({ alloc: {} }),
  reduce(state, action, userId, config) {
    if ((action?.type !== 'add' && action?.type !== 'remove') || !Number.isInteger(action.option)) return state
    if (action.option < 0 || action.option >= config.options.length) return state
    const mine = state.alloc[userId] ?? config.options.map(() => 0)
    const next = mine.slice()
    if (action.type === 'add') {
      if (sum(mine) >= config.dots) return state
      next[action.option]++
    } else {
      if (!next[action.option]) return state
      next[action.option]--
    }
    return { alloc: { ...state.alloc, [userId]: next } }
  },
  project(state, userId, config) {
    const counts = config.options.map(() => 0)
    for (const a of Object.values(state.alloc)) a.forEach((n, i) => { counts[i] += n })
    return { counts, total: sum(counts), mine: (userId && state.alloc[userId]) || config.options.map(() => 0) }
  },
}
