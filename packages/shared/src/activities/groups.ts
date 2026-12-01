import { clean, type ActivityDef } from '../types.ts'

export interface GroupsConfig { prompt: string; mode: 'size' | 'count'; n: number }
/** `assign` maps a joined user to a 0-based group index. Server decides; clients never choose. */
export interface GroupsState { assign: Record<string, number>; seq: number }
export interface GroupsView { counts: number[]; mine: number | null; total: number; seq: number }
export type GroupsAction = { type: 'join' }
export type GroupsHostAction = { type: 'reshuffle' }

const MAX_USERS = 1000
const MAX_GROUPS = 60

const groupCount = (members: number, c: GroupsConfig) =>
  c.mode === 'count' ? c.n : Math.min(MAX_GROUPS, Math.max(1, Math.ceil(members / c.n)))
const countsOf = (s: GroupsState, g: number): number[] => {
  const counts = Array<number>(g).fill(0)
  for (const v of Object.values(s.assign)) if (v < g) counts[v]++
  return counts
}

export const groups: ActivityDef<GroupsConfig, GroupsState, GroupsView, GroupsAction> = {
  type: 'groups',
  parseConfig(raw: any) {
    const mode = raw?.mode === 'count' ? 'count' : 'size'
    const num = Math.floor(Number(raw?.n))
    const n = Math.min(mode === 'count' ? MAX_GROUPS : 100, Math.max(mode === 'count' ? 2 : 1, Number.isFinite(num) ? num : mode === 'count' ? 4 : 3))
    return { prompt: clean(raw?.prompt, 140) || 'Find your group', mode, n }
  },
  init: () => ({ assign: {}, seq: 0 }),
  reduce(state, action, userId, config) {
    if (action?.type !== 'join' || !userId || userId in state.assign) return state
    const members = Object.keys(state.assign).length
    if (members >= MAX_USERS) return state
    let g = groupCount(members, config)
    const counts = countsOf(state, g)
    const min = Math.min(...counts)
    // Size mode: when every group is full, open a new one; otherwise pick randomly among the emptiest.
    let pick: number
    if (config.mode === 'size' && min >= config.n && g < MAX_GROUPS) pick = g
    else {
      const cand = counts.map((c, i) => (c === min ? i : -1)).filter((i) => i >= 0)
      pick = cand[Math.floor(Math.random() * cand.length)]
    }
    return { ...state, assign: { ...state.assign, [userId]: pick } }
  },
  hostReduce(state, action, config) {
    if (action?.type !== 'reshuffle') return state
    const ids = Object.keys(state.assign)
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]] }
    const g = groupCount(ids.length, config)
    const assign: Record<string, number> = {}
    ids.forEach((id, i) => { assign[id] = i % g })
    return { assign, seq: state.seq + 1 }
  },
  project(state, userId, config) {
    const members = Object.keys(state.assign).length
    const g = Math.max(groupCount(members, config), 1 + Math.max(-1, ...Object.values(state.assign)))
    return { counts: countsOf(state, g), mine: userId && userId in state.assign ? state.assign[userId] : null, total: members, seq: state.seq }
  },
}
