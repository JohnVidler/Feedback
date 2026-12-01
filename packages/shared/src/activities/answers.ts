import { clean, type ActivityDef } from '../types.ts'

export interface AnswersConfig { prompt: string }
export interface Answer { id: number; text: string; mine?: boolean }
export interface AnswersState { items: { id: number; text: string; by: string; pinned: boolean }[]; next: number }
export interface AnswersView { items: (Answer & { pinned: boolean })[]; mine: number }
export type AnswersAction = { type: 'submit'; text: string }
export type AnswersHostAction = { type: 'delete'; id: number } | { type: 'pin'; id: number }

const MAX_PER_USER = 3
const MAX_ITEMS = 200
export const ANSWER_MAX = 200

export const answers: ActivityDef<AnswersConfig, AnswersState, AnswersView, AnswersAction> = {
  type: 'answers',
  parseConfig: (raw: any) => ({ prompt: clean(raw?.prompt, 140) || 'What is your answer?' }),
  texts: (a) => (a?.type === 'submit' ? [String(a.text ?? '')] : []),
  init: () => ({ items: [], next: 1 }),
  reduce(state, action, userId) {
    if (action?.type !== 'submit') return state
    const text = clean(action.text, ANSWER_MAX)
    if (!text || state.items.length >= MAX_ITEMS) return state
    if (state.items.filter((i) => i.by === userId).length >= MAX_PER_USER) return state
    return { items: [...state.items, { id: state.next, text, by: userId, pinned: false }], next: state.next + 1 }
  },
  hostReduce(state, action) {
    if (action?.type === 'delete') return { ...state, items: state.items.filter((i) => i.id !== action.id) }
    if (action?.type === 'pin') return { ...state, items: state.items.map((i) => (i.id === action.id ? { ...i, pinned: !i.pinned } : i)) }
    return state
  },
  project(state, userId) {
    // pinned first, then newest first
    const items = [...state.items].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.id - a.id)
      .map((i) => ({ id: i.id, text: i.text, pinned: i.pinned, mine: userId !== null && i.by === userId }))
    return { items, mine: userId ? state.items.filter((i) => i.by === userId).length : 0 }
  },
}
export const ANSWERS_PER_USER = MAX_PER_USER
