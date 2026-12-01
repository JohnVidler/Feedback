import { clean, type ActivityDef } from '../types.ts'

export interface PickerConfig { prompt: string; source: 'voters' | 'list'; names: string[]; noRepeat: boolean }
export interface PickerSpin { seq: number; names: string[]; index: number }
export interface PickerState { joined: Record<string, string>; drawn: string[]; spin: PickerSpin | null }
export interface PickerView { pool: string[]; spin: PickerSpin | null; joined: boolean; drawn: string[] }
export type PickerAction = { type: 'join'; name: string } | { type: 'leave' }
export type PickerHostAction = { type: 'spin' } | { type: 'reset' }

const MAX_POOL = 300
const MAX_SPIN_NAMES = 60 // names shipped with a spin (the drum only needs a sample)

/** Entrants available right now (drawn ones excluded when noRepeat). */
const poolOf = (s: PickerState, c: PickerConfig): string[] => {
  const all = c.source === 'list' ? c.names : Object.values(s.joined)
  if (!c.noRepeat) return all
  const drawn = [...s.drawn]
  return all.filter((n) => { const i = drawn.indexOf(n); if (i < 0) return true; drawn.splice(i, 1); return false })
}

export const picker: ActivityDef<PickerConfig, PickerState, PickerView, PickerAction> = {
  type: 'picker',
  parseConfig(raw: any) {
    const source = raw?.source === 'list' ? 'list' : 'voters'
    const text = typeof raw?.names === 'string' ? raw.names.split('\n') : Array.isArray(raw?.names) ? raw.names : []
    const names = text.map((n: unknown) => clean(n, 40)).filter(Boolean).slice(0, MAX_POOL)
    if (source === 'list' && names.length < 2) throw new Error('Need at least two names')
    return { prompt: clean(raw?.prompt, 140) || 'Who is it going to be?', source, names, noRepeat: raw?.noRepeat !== false }
  },
  texts: (a) => (a?.type === 'join' ? [String(a.name ?? '')] : []),
  init: () => ({ joined: {}, drawn: [], spin: null }),
  reduce(state, action, userId, config) {
    if (config.source !== 'voters') return state
    if (action?.type === 'join') {
      const name = clean(action.name, 30)
      if (!name || state.joined[userId] === name) return state
      if (!(userId in state.joined) && Object.keys(state.joined).length >= MAX_POOL) return state
      return { ...state, joined: { ...state.joined, [userId]: name } }
    }
    if (action?.type === 'leave' && userId in state.joined) {
      const joined = { ...state.joined }
      delete joined[userId]
      return { ...state, joined }
    }
    return state
  },
  /** Server picks the winner; clients only animate to `spin.index`. */
  hostReduce(state, action, config) {
    if (action?.type === 'reset') return { ...state, drawn: [], spin: state.spin && { ...state.spin } }
    if (action?.type !== 'spin') return state
    const pool = poolOf(state, config)
    if (!pool.length) return state
    const winner = pool[Math.floor(Math.random() * pool.length)]
    // Drum sample: the winner plus a shuffled handful of the rest.
    const rest = pool.filter((_, i) => i !== pool.indexOf(winner))
    for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]] }
    const names = rest.slice(0, MAX_SPIN_NAMES - 1)
    const index = Math.floor(Math.random() * (names.length + 1))
    names.splice(index, 0, winner)
    return { ...state, drawn: [...state.drawn, winner], spin: { seq: (state.spin?.seq ?? 0) + 1, names, index } }
  },
  project(state, userId, config) {
    return { pool: poolOf(state, config), spin: state.spin, joined: !!userId && userId in state.joined, drawn: state.drawn }
  },
}
