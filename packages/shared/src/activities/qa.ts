import { clean, type ActivityDef } from '../types.ts'

export interface QaConfig { prompt: string }
export interface QaQuestion { id: number; text: string; author: string; ups: string[]; answered: boolean; hidden: boolean }
export interface QaState { questions: QaQuestion[]; next: number }
export interface QaView {
  questions: { id: number; text: string; votes: number; mine: boolean; upvoted: boolean; answered: boolean }[]
  /** How many questions this user may still ask. */
  left: number
}
export type QaAction = { type: 'ask'; text: string } | { type: 'up'; id: number }
/** Host-only: toggle answered, or hide (remove from view) a question. */
export type QaHostAction = { type: 'answer'; id: number } | { type: 'hide'; id: number }

const MAX_QUESTIONS = 150
export const QA_PER_USER = 3

export const qa: ActivityDef<QaConfig, QaState, QaView, QaAction> = {
  type: 'qa',
  parseConfig: (raw: any) => ({ prompt: clean(raw?.prompt, 140) || 'Ask a question, or upvote one' }),
  texts: (a) => (a?.type === 'ask' ? [String(a.text ?? '')] : []),
  init: () => ({ questions: [], next: 1 }),
  reduce(state, action, userId) {
    if (action?.type === 'ask') {
      const text = clean(action.text, 200)
      const mine = state.questions.filter((q) => q.author === userId).length
      if (!text || mine >= QA_PER_USER || state.questions.length >= MAX_QUESTIONS) return state
      return { ...state, questions: [...state.questions, { id: state.next, text, author: userId, ups: [], answered: false, hidden: false }], next: state.next + 1 }
    }
    if (action?.type === 'up') {
      const q = state.questions.find((x) => x.id === action.id)
      if (!q || q.hidden || q.author === userId) return state // own question already counts
      const ups = q.ups.includes(userId) ? q.ups.filter((u) => u !== userId) : [...q.ups, userId]
      return { ...state, questions: state.questions.map((x) => (x === q ? { ...q, ups } : x)) }
    }
    return state
  },
  hostReduce(state, action: QaHostAction) {
    if (!state.questions.some((q) => q.id === (action as any)?.id)) return state
    if (action.type === 'answer') return { ...state, questions: state.questions.map((q) => (q.id === action.id ? { ...q, answered: !q.answered } : q)) }
    if (action.type === 'hide') return { ...state, questions: state.questions.map((q) => (q.id === action.id ? { ...q, hidden: true } : q)) }
    return state
  },
  project(state, userId) {
    const questions = state.questions
      .filter((q) => !q.hidden)
      .map((q) => ({ id: q.id, text: q.text, votes: q.ups.length + 1, mine: q.author === userId, upvoted: !!userId && q.ups.includes(userId), answered: q.answered }))
      // open questions first (by votes), answered sink to the bottom
      .sort((a, b) => Number(a.answered) - Number(b.answered) || b.votes - a.votes || a.id - b.id)
    const used = userId ? state.questions.filter((q) => q.author === userId).length : 0
    return { questions, left: Math.max(0, QA_PER_USER - used) }
  },
}
