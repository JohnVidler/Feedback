import { clean, type ActivityDef } from '../types.ts'

export type TimerMode = 'countdown' | 'countup' | 'clock'
export interface TimerConfig { label: string; mode: TimerMode; /** countdown length, seconds */ seconds: number }
/** `elapsed` = ms accumulated before the current run; `startedAt` = server ms when running, else null. */
export interface TimerState { elapsed: number; startedAt: number | null }
/** `now` is the server clock at projection; clients derive an offset from it. */
export interface TimerView { running: boolean; elapsed: number; startedAt: number | null; now: number }
export type TimerHostAction = { type: 'start' } | { type: 'pause' } | { type: 'reset' }

const MAX_SECONDS = 24 * 3600

export const timer: ActivityDef<TimerConfig, TimerState, TimerView, never> = {
  type: 'timer',
  parseConfig(raw: any) {
    const mode: TimerMode = raw?.mode === 'countup' || raw?.mode === 'clock' ? raw.mode : 'countdown'
    const s = Math.round(Number(raw?.seconds))
    return { label: clean(raw?.label, 80), mode, seconds: Number.isFinite(s) ? Math.min(MAX_SECONDS, Math.max(1, s)) : 300 }
  },
  init: () => ({ elapsed: 0, startedAt: null }),
  reduce: (state) => state, // voters can't act
  hostReduce(state, action, config, now = Date.now()) {
    if (config.mode === 'clock') return state
    if (action?.type === 'start' && state.startedAt === null) return { ...state, startedAt: now }
    if (action?.type === 'pause' && state.startedAt !== null) return { elapsed: state.elapsed + (now - state.startedAt), startedAt: null }
    if (action?.type === 'reset') return { elapsed: 0, startedAt: null }
    return state
  },
  project: (state, _u, _c, now = Date.now()) => ({ running: state.startedAt !== null, elapsed: state.elapsed, startedAt: state.startedAt, now }),
}
