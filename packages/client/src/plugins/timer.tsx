import { useEffect, useRef, useState } from 'react'
import type { TimerConfig, TimerHostAction, TimerMode, TimerView } from '@feedback/shared'
import { GhostButton, inputCls } from '../components/ui.tsx'
import type { ConfigProps, DisplayProps, PluginUI, VoterProps } from './types.ts'
import { TimerIcon } from './icons.tsx'

const defaultConfig: TimerConfig = { label: '', mode: 'countdown', seconds: 300 }
const MODES: { id: TimerMode; label: string }[] = [
  { id: 'countdown', label: '⏳ Countdown' },
  { id: 'countup', label: '⏱ Count up' },
  { id: 'clock', label: '🕐 Clock' },
]

function ConfigForm({ config, onChange }: ConfigProps<TimerConfig>) {
  const mins = Math.floor(config.seconds / 60), secs = config.seconds % 60
  const setDur = (m: number, s: number) => onChange({ ...config, seconds: Math.max(1, Math.min(24 * 3600, m * 60 + s)) })
  return (
    <div className="space-y-3">
      <input className={inputCls} placeholder="Label (optional, e.g. Group discussion)" value={config.label} onChange={(e) => onChange({ ...config, label: e.target.value })} />
      <div className="flex gap-2">
        {MODES.map((m) => (
          <button key={m.id} onClick={() => onChange({ ...config, mode: m.id })} className={`flex-1 rounded-xl border px-2 py-2 font-medium ${config.mode === m.id ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 dark:border-slate-700'}`}>{m.label}</button>
        ))}
      </div>
      {config.mode === 'countdown' && (
        <div className="flex items-center gap-2">
          <input type="number" min={0} max={1440} className={inputCls} aria-label="Minutes" value={mins} onChange={(e) => setDur(Number(e.target.value) || 0, secs)} /> <span>min</span>
          <input type="number" min={0} max={59} className={inputCls} aria-label="Seconds" value={secs} onChange={(e) => setDur(mins, Number(e.target.value) || 0)} /> <span>sec</span>
        </div>
      )}
    </div>
  )
}

const pad = (n: number) => String(n).padStart(2, '0')
function fmt(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60)
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${pad(m)}:${pad(s % 60)}`
}

/** Re-renders ~4×/s while `on`. */
function useNow(on: boolean): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!on) return
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [on])
  return now
}

function Display({ config, view, big, host }: DisplayProps<TimerConfig, TimerView>) {
  const clock = config.mode === 'clock'
  const now = useNow(clock || view.running)
  // Offset between server and local clocks, taken when this view arrived (view.now is fresh per broadcast).
  const offset = useRef({ at: NaN, v: 0 })
  if (offset.current.at !== view.now) offset.current = { at: view.now, v: view.now - Date.now() }
  const elapsed = view.elapsed + (view.startedAt !== null ? Math.max(0, now + offset.current.v - view.startedAt) : 0)
  const down = config.mode === 'countdown'
  const remaining = config.seconds * 1000 - elapsed
  const done = down && remaining <= 0
  const text = clock ? new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : fmt(down ? Math.ceil(remaining / 1000) * 1000 : elapsed)
  const act = (a: TimerHostAction) => host?.(a)
  return (
    <div className="flex w-full flex-col items-center gap-4 text-center">
      {config.label && <h2 data-in className={`font-bold ${big ? 'text-6xl' : 'text-xl'}`}>{config.label}</h2>}
      <p data-in role="timer" className={`font-black tabular-nums leading-none ${big ? 'text-[16rem]' : 'text-7xl'} ${done ? 'text-rose-500 animate-pulse' : ''}`}>{text}</p>
      {done && <p className={`font-bold text-rose-500 ${big ? 'text-6xl' : 'text-xl'}`}>Time’s up!</p>}
      {host && !clock && (
        <div className="flex gap-2">
          {view.running
            ? <GhostButton onClick={() => act({ type: 'pause' })}>⏸ Pause</GhostButton>
            : <GhostButton onClick={() => act({ type: 'start' })} disabled={done}>▶ {view.elapsed ? 'Resume' : 'Start'}</GhostButton>}
          <GhostButton onClick={() => act({ type: 'reset' })}>↺ Reset</GhostButton>
        </div>
      )}
    </div>
  )
}

function Voter({ config, view }: VoterProps<TimerConfig, TimerView>) {
  return <Display config={config} view={view} users={0} big={false} />
}

export const timerUI: PluginUI = { type: 'timer', icon: TimerIcon, name: 'Timer', blurb: 'Countdown, count-up or wall clock on the big screen and devices', defaultConfig, ConfigForm, Display, Voter, noVoteFlight: true }
