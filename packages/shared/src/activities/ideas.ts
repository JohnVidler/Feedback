import { clean, type ActivityDef } from '../types.ts'

export interface IdeasConfig {
  prompt: string
  /** Big-screen layout: rank-ordered list or sticky notes sized by votes. */
  display: 'list' | 'notes'
  /** How many top points the big screen shows (the rest are hidden; unlimited are accepted). */
  top: number
}
export interface IdeasState { points: { id: number; text: string; author: string }[]; votes: Record<string, number>; next: number }
export interface IdeasView {
  points: { id: number; text: string; votes: number; mine: boolean }[]
  /** What this user did: raised a point, voted, or nothing yet. */
  role: 'none' | 'author' | 'voter'
  voters: number
  /** Id of the point this user backed, if any. */
  myVote: number | null
}
export type IdeasAction = { type: 'submit'; text: string } | { type: 'promote'; id: number }
/** Host-only: remove a point, releasing its author and every backer to raise/vote again. */
export type IdeasHostAction = { type: 'delete'; id: number }

const MAX_POINTS = 100

export const ideas: ActivityDef<IdeasConfig, IdeasState, IdeasView, IdeasAction> = {
  type: 'ideas',
  parseConfig: (raw: any) => ({
    prompt: clean(raw?.prompt, 140) || 'Raise a point, or back someone else’s',
    display: raw?.display === 'notes' ? 'notes' : 'list',
    top: Math.min(30, Math.max(3, Math.round(Number(raw?.top)) || 10)),
  }),
  texts: (a) => (a?.type === 'submit' ? [String(a.text ?? '')] : []),
  init: () => ({ points: [], votes: {}, next: 1 }),
  reduce(state, action, userId) {
    const isAuthor = state.points.some((p) => p.author === userId)
    const isVoter = state.votes[userId] !== undefined
    if (action?.type === 'submit') {
      const text = clean(action.text)
      if (!text || isAuthor || isVoter || state.points.length >= MAX_POINTS) return state
      return { ...state, points: [...state.points, { id: state.next, text, author: userId }], next: state.next + 1 }
    }
    if (action?.type === 'promote') {
      const target = state.points.find((p) => p.id === action.id)
      if (!target || isAuthor || state.votes[userId] === target.id) return state // voters may switch
      return { ...state, votes: { ...state.votes, [userId]: target.id } }
    }
    return state
  },
  hostReduce(state, action: IdeasHostAction) {
    if (action?.type !== 'delete' || !state.points.some((p) => p.id === action.id)) return state
    // Dropping the point frees its author (no longer an author) and every backer (their vote is removed).
    const votes = Object.fromEntries(Object.entries(state.votes).filter(([, id]) => id !== action.id))
    return { ...state, points: state.points.filter((p) => p.id !== action.id), votes }
  },
  project(state, userId) {
    const tally = new Map<number, number>()
    for (const id of Object.values(state.votes)) tally.set(id, (tally.get(id) ?? 0) + 1)
    // Raising a point counts as a vote for it.
    for (const p of state.points) tally.set(p.id, (tally.get(p.id) ?? 0) + 1)
    const points = state.points
      .map((p) => ({ id: p.id, text: p.text, votes: (tally.get(p.id) ?? 0), mine: p.author === userId }))
      .sort((a, b) => b.votes - a.votes || a.id - b.id)
    const role = !userId ? 'none' : points.some((p) => p.mine) ? 'author' : state.votes[userId] !== undefined ? 'voter' : 'none'
    return { points, role, voters: Object.keys(state.votes).length + state.points.length, myVote: userId ? (state.votes[userId] ?? null) : null }
  },
}
