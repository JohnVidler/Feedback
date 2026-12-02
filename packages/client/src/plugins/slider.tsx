import { useEffect, useRef, useState } from 'react'
import type { SliderAction, SliderConfig, SliderView } from '@feedback/shared'
import { Num, useTweenArray } from '../components/anim.tsx'
import { inputCls } from '../components/ui.tsx'
import type { ConfigProps, DisplayProps, PluginUI, VoterProps } from './types.ts'
import { SliderIcon } from './icons.tsx'

const defaultConfig: SliderConfig = { prompt: '', left: 'Disagree', right: 'Agree', summary: 'percent' }

function ConfigForm({ config, onChange }: ConfigProps<SliderConfig>) {
  return (
    <div className="space-y-3">
      <input className={inputCls} placeholder="Statement or question" value={config.prompt} onChange={(e) => onChange({ ...config, prompt: e.target.value })} />
      <div className="flex gap-2">
        <input className={inputCls} placeholder="Left label" value={config.left} onChange={(e) => onChange({ ...config, left: e.target.value })} />
        <input className={inputCls} placeholder="Right label" value={config.right} onChange={(e) => onChange({ ...config, right: e.target.value })} />
      </div>
      <div className="flex gap-2">
        {(['percent', 'words'] as const).map((s) => (
          <button key={s} onClick={() => onChange({ ...config, summary: s })} className={`flex-1 rounded-xl border px-3 py-2 font-medium ${config.summary === s ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 dark:border-slate-700'}`}>
            {s === 'percent' ? 'Big percentage' : 'In words'}
          </button>
        ))}
      </div>
    </div>
  )
}

/** Humanised summary of where the room sits. */
function words(values: number[], left: string, right: string): string {
  const n = values.length
  if (!n) return '—'
  const r = values.filter((v) => v > 55).length, l = values.filter((v) => v < 45).length
  const side = r >= l ? right : left, k = Math.max(r, l), f = k / n
  if (f >= 0.95) return `All ${side}`
  if (f >= 0.7) return `Most ${side}`
  if (f >= 0.55) return `Slightly more ${side}`
  return 'Split'
}

function Display({ config, view, big }: DisplayProps<SliderConfig, SliderView>) {
  const pos = useTweenArray(view.values)
  // stack dots that land close together into rows so the swarm stays readable
  const rows: number[] = []
  const dots = pos.map((p, i) => {
    const near = rows.filter((x) => Math.abs(x - p) < 2.5).length
    rows.push(p)
    return { p, row: near, i }
  })
  const dot = big ? 28 : 14
  return (
    <div className="flex w-full flex-col gap-6">
      <h2 data-in className={`font-bold ${big ? 'text-6xl' : 'text-xl'}`}>{config.prompt}</h2>
      <div data-in className="relative w-full" style={{ height: dot * 8 }}>
        <div className="absolute inset-x-0 bottom-0 h-1 rounded bg-current opacity-30" />
        {dots.map((d) => (
          <span key={d.i} className="absolute rounded-full bg-indigo-500 opacity-80" style={{ width: dot, height: dot, left: `calc(${d.p}% - ${dot / 2}px)`, bottom: 8 + d.row * dot * 1.05 }} />
        ))}
      </div>
      <div className={`flex justify-between font-semibold opacity-70 ${big ? 'text-4xl' : 'text-sm'}`}><span>{config.left}</span><span>{config.right}</span></div>
      {config.summary === 'percent' ? (
        <p data-in className={`flex items-baseline justify-between font-bold ${big ? 'text-8xl' : 'text-3xl'}`}>
          <span><Num value={100 - view.mean} />%</span>
          <span><Num value={view.mean} />%</span>
        </p>
      ) : (
        <p data-in className={`text-center font-bold ${big ? 'text-8xl' : 'text-3xl'}`}>{words(view.values, config.left, config.right)}</p>
      )}
      <p data-in className={`mt-4 text-center opacity-40 ${big ? 'text-3xl' : 'text-sm'}`}><Num value={view.total} /> vote{view.total === 1 ? '' : 's'}</p>
    </div>
  )
}

function Voter({ config, view, send }: VoterProps<SliderConfig, SliderView, SliderAction>) {
  const [val, setVal] = useState(view.mine ?? 50)
  const [touched, setTouched] = useState(view.mine !== null)
  const last = useRef(0)
  const timer = useRef<number>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const change = (v: number) => {
    setVal(v); setTouched(true)
    clearTimeout(timer.current)
    const wait = Math.max(0, 150 - (Date.now() - last.current))
    timer.current = window.setTimeout(() => { last.current = Date.now(); send({ type: 'set', value: v }) }, wait)
  }
  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-2xl font-bold">{config.prompt}</h2>
      <input type="range" min={0} max={100} value={val} onChange={(e) => change(Number(e.target.value))} aria-label={config.prompt} className="h-12 w-full accent-indigo-600" />
      <div className="flex justify-between text-lg font-semibold"><span>{config.left}</span><span>{config.right}</span></div>
      <p className="text-center text-slate-500">{touched ? 'Vote recorded ✓ — drag to change it' : 'Drag the slider to vote'}</p>
    </div>
  )
}

export const sliderUI: PluginUI = { type: 'slider', icon: SliderIcon, name: 'Slider', blurb: 'Drag between two extremes; votes form a swarm on a line', defaultConfig, ConfigForm, Display, Voter, noVoteFlight: true }
