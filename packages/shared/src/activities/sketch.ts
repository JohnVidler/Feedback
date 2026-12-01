import { clean, type ActivityDef } from '../types.ts'

export const SKETCH_COLORS = 16 // palette size; the client maps index -> colour
export interface SketchConfig { prompt: string; size: number; lockSec: number }
/** `pixels` is size*size chars: '.' = empty, else a hex palette index. */
export interface SketchState { pixels: string; last: Record<string, number>; frozen: boolean; /** every pixel ever placed in this activity (survives clear) */ placed: number }
export interface SketchView { size: number; pixels: string; frozen: boolean; lockSec: number; placed: number; /** ms until this user may place again */ waitMs: number }
export type SketchAction = { type: 'pixel'; x: number; y: number; color: number }
export type SketchHostAction = { type: 'clear' } | { type: 'freeze'; frozen: boolean }

const int = (v: unknown, lo: number, hi: number, d: number) => {
  const n = Math.round(Number(v))
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d
}

export const sketch: ActivityDef<SketchConfig, SketchState, SketchView, SketchAction> = {
  type: 'sketch',
  parseConfig: (raw: any) => ({
    prompt: clean(raw?.prompt, 140) || 'Draw something together',
    size: int(raw?.size, 8, 64, 32),
    lockSec: int(raw?.lockSec, 0, 120, 5),
  }),
  init: (c) => ({ pixels: '.'.repeat(c.size * c.size), last: {}, frozen: false, placed: 0 }),
  /** `now` is the server timestamp (ms); the lock is enforced against it, never against client clocks. */
  reduce(state, action, userId, config, now = Date.now()) {
    if (action?.type !== 'pixel' || state.frozen) return state
    const { x, y, color } = action
    if (!Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(color)) return state
    if (x < 0 || y < 0 || x >= config.size || y >= config.size || color < 0 || color >= SKETCH_COLORS) return state
    const prev = state.last[userId]
    if (prev !== undefined && now - prev < config.lockSec * 1000) return state
    const i = y * config.size + x
    return { ...state, pixels: state.pixels.slice(0, i) + color.toString(16) + state.pixels.slice(i + 1), last: { ...state.last, [userId]: now }, placed: state.placed + 1 }
  },
  hostReduce(state, a, config) {
    if (a?.type === 'clear') return { ...state, pixels: '.'.repeat(config.size * config.size), last: {} }
    if (a?.type === 'freeze') return { ...state, frozen: !!a.frozen }
    return state
  },
  project(state, userId, config) {
    const last = userId ? state.last[userId] : undefined
    const waitMs = last === undefined ? 0 : Math.max(0, last + config.lockSec * 1000 - Date.now())
    return { size: config.size, pixels: state.pixels, frozen: state.frozen, lockSec: config.lockSec, placed: state.placed, waitMs }
  },
}
