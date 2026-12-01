import { clean, type ActivityDef } from '../types.ts'

export interface RankingConfig { question: string; items: string[] }
export interface RankingState { orders: Record<string, number[]> }
/** `items` is sorted best-first (Borda); `avg` is the mean 1-based rank. `mine` is the user's order (item indices, best first) or null. */
export interface RankingView { items: { index: number; score: number; avg: number }[]; total: number; mine: number[] | null }
export type RankingAction = { type: 'rank'; order: number[] }

export const ranking: ActivityDef<RankingConfig, RankingState, RankingView, RankingAction> = {
  type: 'ranking',
  parseConfig(raw: any) {
    const items = (Array.isArray(raw?.items) ? raw.items : []).map((o: unknown) => clean(o, 60)).filter(Boolean).slice(0, 5)
    if (items.length < 3) throw new Error('Need 3 to 5 items')
    return { question: clean(raw?.question, 140) || 'Rank these', items }
  },
  init: () => ({ orders: {} }),
  reduce(state, action, userId, config) {
    const o = action?.order
    const n = config.items.length
    if (action?.type !== 'rank' || !Array.isArray(o) || o.length !== n) return state
    if (!o.every((x) => Number.isInteger(x) && x >= 0 && x < n) || new Set(o).size !== n) return state
    return { orders: { ...state.orders, [userId]: o.slice() } }
  },
  project(state, userId, config) {
    const n = config.items.length
    const orders = Object.values(state.orders)
    const score = config.items.map(() => 0)
    const rankSum = config.items.map(() => 0)
    for (const ord of orders) ord.forEach((item, pos) => { score[item] += n - 1 - pos; rankSum[item] += pos + 1 })
    const items = config.items
      .map((_, index) => ({ index, score: score[index], avg: orders.length ? rankSum[index] / orders.length : 0 }))
      .sort((a, b) => b.score - a.score || a.index - b.index)
    return { items, total: orders.length, mine: userId ? (state.orders[userId] ?? null) : null }
  },
}
