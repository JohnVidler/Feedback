import { clean, type ActivityDef } from '../types.ts'

/** Each axis has 5 stops: -2..+2. */
export const MATRIX_MIN = -2
export const MATRIX_MAX = 2
export interface MatrixAxis { low: string; high: string }
export interface MatrixConfig { prompt: string; x: MatrixAxis; y: MatrixAxis }
export interface MatrixState { points: Record<string, [number, number]> }
/** `cells[y + 2][x + 2]` = votes; row 0 is y = -2 (bottom of the grid). */
export interface MatrixView { cells: number[][]; total: number; mine: [number, number] | null }
export type MatrixAction = { type: 'set'; x: number; y: number }

const axis = (raw: any, low: string, high: string): MatrixAxis => ({ low: clean(raw?.low, 30) || low, high: clean(raw?.high, 30) || high })
const stop = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= MATRIX_MIN && v <= MATRIX_MAX ? v : null)

export const matrix: ActivityDef<MatrixConfig, MatrixState, MatrixView, MatrixAction> = {
  type: 'matrix',
  parseConfig: (raw: any) => ({
    prompt: clean(raw?.prompt, 140) || 'Where would you place it?',
    x: axis(raw?.x, 'Low effort', 'High effort'),
    y: axis(raw?.y, 'Low impact', 'High impact'),
  }),
  init: () => ({ points: {} }),
  reduce(state, action, userId) {
    if (action?.type !== 'set') return state
    const x = stop(action.x), y = stop(action.y)
    if (x === null || y === null) return state
    const cur = state.points[userId]
    if (cur && cur[0] === x && cur[1] === y) return state
    return { points: { ...state.points, [userId]: [x, y] } }
  },
  project(state, userId) {
    const n = MATRIX_MAX - MATRIX_MIN + 1
    const cells = Array.from({ length: n }, () => Array<number>(n).fill(0))
    const pts = Object.values(state.points)
    for (const [x, y] of pts) cells[y - MATRIX_MIN][x - MATRIX_MIN]++
    return { cells, total: pts.length, mine: userId ? (state.points[userId] ?? null) : null }
  },
}
