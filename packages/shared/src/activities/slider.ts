import { clean, type ActivityDef } from '../types.ts'

export interface SliderConfig { prompt: string; left: string; right: string; summary: 'percent' | 'words' }
export interface SliderState { values: Record<string, number> }
/** `values` are all votes (0-100, ascending, anonymous). */
export interface SliderView { values: number[]; total: number; mean: number; mine: number | null }
export type SliderAction = { type: 'set'; value: number }

export const slider: ActivityDef<SliderConfig, SliderState, SliderView, SliderAction> = {
  type: 'slider',
  parseConfig(raw: any) {
    return {
      prompt: clean(raw?.prompt, 140) || 'How much do you agree?',
      left: clean(raw?.left, 30) || 'Disagree',
      right: clean(raw?.right, 30) || 'Agree',
      summary: raw?.summary === 'words' ? 'words' : 'percent',
    }
  },
  init: () => ({ values: {} }),
  reduce(state, action, userId) {
    if (action?.type !== 'set' || typeof action.value !== 'number' || !Number.isFinite(action.value)) return state
    const v = Math.round(Math.min(100, Math.max(0, action.value)))
    if (state.values[userId] === v) return state
    return { values: { ...state.values, [userId]: v } }
  },
  project(state, userId) {
    const values = Object.values(state.values).sort((a, b) => a - b)
    const total = values.length
    const mean = total ? Math.round(values.reduce((s, v) => s + v, 0) / total) : 0
    return { values, total, mean, mine: userId ? (state.values[userId] ?? null) : null }
  },
}
