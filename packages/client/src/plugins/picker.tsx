import { useEffect, useRef, useState } from 'react'
import type { PickerAction, PickerConfig, PickerSpin, PickerView } from '@feedback/shared'
import { reduced } from '../components/anim.tsx'
import { Button, GhostButton, inputCls } from '../components/ui.tsx'
import type { ConfigProps, DisplayProps, PluginUI, VoterProps } from './types.ts'
import { PickerIcon } from './icons.tsx'

const SPIN_MS = 4500 // keep pace: never longer than 5 s
const mod = (a: number, n: number) => ((a % n) + n) % n

function ConfigForm({ config, onChange }: ConfigProps<PickerConfig>) {
  const set = (p: Partial<PickerConfig>) => onChange({ ...config, ...p })
  return (
    <div className="flex flex-col gap-3">
      <input className={inputCls} placeholder="Prompt (e.g. Who presents next?)" value={config.prompt} onChange={(e) => set({ prompt: e.target.value })} />
      <div className="flex gap-2">
        {(['voters', 'list'] as const).map((s) => (
          <GhostButton key={s} type="button" className={config.source === s ? 'bg-slate-200 dark:bg-slate-700' : ''} onClick={() => set({ source: s })}>
            {s === 'voters' ? 'Voters who join' : 'My own list'}
          </GhostButton>
        ))}
      </div>
      {config.source === 'list' && (
        <textarea className={inputCls} rows={5} placeholder="One name per line" value={config.names.join('\n')} onChange={(e) => set({ names: e.target.value.split('\n') })} />
      )}
      <label className="flex items-center gap-2"><input type="checkbox" checked={config.noRepeat} onChange={(e) => set({ noRepeat: e.target.checked })} /> Don’t pick the same name twice</label>
    </div>
  )
}

/**
 * Edge-on drum. The server already chose `spin.index`; we only decelerate a virtual position onto it.
 * Items are laid out by their distance from the (fractional) centre position `p`.
 */
function Drum({ spin, big, seenSeq }: { spin: PickerSpin; big: boolean; seenSeq: number | null }) {
  const n = spin.names.length
  const h = big ? 120 : 56
  const [p, setP] = useState(spin.index)
  const lastSeq = useRef(seenSeq) // spin already present when the view mounted: show settled, don't replay
  const pRef = useRef(spin.index)
  const [done, setDone] = useState(true)

  useEffect(() => {
    if (lastSeq.current === spin.seq) return
    const prevSeq = lastSeq.current
    lastSeq.current = spin.seq
    const from = pRef.current
    // Land on a congruent index at least ~3 full turns (and 30+ names) away.
    const turns = Math.max(3, Math.ceil(30 / n))
    const to = from + n * turns + mod(spin.index - from, n)
    if (reduced()) { pRef.current = to; setP(to); setDone(true); return }
    setDone(false)
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / SPIN_MS)
      const v = from + (to - from) * (1 - Math.pow(1 - t, 4)) // easeOutQuart: fast, then settle
      pRef.current = v
      setP(v)
      if (t < 1) raf = requestAnimationFrame(tick)
      else setDone(true)
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); lastSeq.current = prevSeq } // StrictMode-safe
  }, [spin.seq, spin.index, n])

  const c = Math.round(p)
  const slots = [-3, -2, -1, 0, 1, 2, 3].map((k) => c + k)
  return (
    <div className="relative mx-auto w-full overflow-hidden" style={{ height: h * 7 }} aria-live="polite">
      <div className={`pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 rounded-2xl border-y-4 ${done ? 'border-emerald-400' : 'border-indigo-400/60'}`} style={{ height: h }} />
      {slots.map((i) => {
        const off = i - p
        const a = Math.abs(off)
        return (
          <div key={i} className={`absolute inset-x-0 top-1/2 truncate px-4 text-center font-bold ${done && i === c ? 'text-emerald-400' : ''}`}
            style={{ height: h, lineHeight: `${h}px`, fontSize: h * 0.62, transform: `translateY(${off * h - h / 2}px) scale(${Math.max(0.3, 1 - a * 0.22)})`, opacity: Math.max(0, 1 - a * 0.3) }}>
            {spin.names[mod(i, n)]}
          </div>
        )
      })}
    </div>
  )
}

function Display({ config, view, users, big, host }: DisplayProps<PickerConfig, PickerView>) {
  const count = view.pool.length
  const seenSeq = useRef(view.spin?.seq ?? null).current // a spin that arrives later must animate
  return (
    <div className="flex w-full flex-col gap-6">
      <h2 data-in className={`font-bold ${big ? 'text-6xl' : 'text-xl'}`}>{config.prompt}</h2>
      {view.spin ? <Drum spin={view.spin} big={big} seenSeq={seenSeq} /> : (
        <p className={`opacity-60 ${big ? 'text-4xl' : ''}`}>{count ? `${count} in the draw${config.source === 'voters' ? ` (of ${users} here)` : ''}` : 'Waiting for people to join…'}</p>
      )}
      {view.spin && <p className={`opacity-60 ${big ? 'text-3xl' : ''}`}>{count} left in the draw</p>}
      {host && (
        <div className="flex gap-2">
          <Button disabled={!count} onClick={() => host({ type: 'spin' })}>{view.spin ? 'Spin again' : 'Spin'}</Button>
          {view.drawn.length > 0 && <GhostButton onClick={() => host({ type: 'reset' })}>Reset draw</GhostButton>}
        </div>
      )}
    </div>
  )
}

function Voter({ config, view, send }: VoterProps<PickerConfig, PickerView, PickerAction>) {
  const [name, setName] = useState('')
  const winner = view.spin ? view.spin.names[view.spin.index] : null
  // Hold the reveal until the drum has had time to land.
  const [shown, setShown] = useState<number | null>(view.spin?.seq ?? null)
  useEffect(() => {
    if (!view.spin || view.spin.seq === shown) return
    const t = setTimeout(() => setShown(view.spin!.seq), reduced() ? 0 : SPIN_MS + 300)
    return () => clearTimeout(t)
  }, [view.spin, shown])
  const revealed = view.spin && shown === view.spin.seq
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-2xl font-bold">{config.prompt}</h2>
      {config.source === 'voters' && (view.joined ? (
        <>
          <p className="text-center text-lg text-slate-500">You’re in the draw ✓</p>
          <GhostButton onClick={() => send({ type: 'leave' })}>Leave the draw</GhostButton>
        </>
      ) : (
        <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim()) send({ type: 'join', name }) }}>
          <input className={inputCls} maxLength={30} placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
          <Button disabled={!name.trim()}>Join the draw</Button>
        </form>
      ))}
      {config.source === 'list' && <p className="text-slate-500">{view.pool.length} names in the draw</p>}
      <p className="text-center text-3xl font-bold">{revealed ? `🎉 ${winner}` : view.spin ? '🎡 …' : ''}</p>
    </div>
  )
}

export const pickerUI: PluginUI = {
  type: 'picker', icon: PickerIcon, name: 'Random picker', blurb: 'Spin a drum to pick someone at random',
  defaultConfig: { prompt: '', source: 'voters', names: [], noRepeat: true },
  ConfigForm, Display, Voter,
}
