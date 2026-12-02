import { useState } from 'react'
import type { GuessAction, GuessConfig, GuessHostAction, GuessView } from '@feedback/shared'
import { Num } from '../components/anim.tsx'
import { inputCls } from '../components/ui.tsx'
import type { ConfigProps, DisplayProps, PluginUI, VoterProps } from './types.ts'
import { GuessIcon } from './icons.tsx'

const defaultConfig: GuessConfig = { question: '', unit: '' }
const fmt = (n: number | null) => (n === null ? '–' : Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100))

function ConfigForm({ config, onChange }: ConfigProps<GuessConfig>) {
  return (
    <div className="space-y-3">
      <input className={inputCls} placeholder="Question (e.g. How many jelly beans?)" value={config.question} onChange={(e) => onChange({ ...config, question: e.target.value })} />
      <input className={inputCls} placeholder="Unit (optional)" maxLength={12} value={config.unit} onChange={(e) => onChange({ ...config, unit: e.target.value })} />
    </div>
  )
}

function HostAnswer({ view, host }: { view: GuessView; host: (a: GuessHostAction) => void }) {
  const [v, setV] = useState('')
  const n = Number(v)
  return (
    <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); if (v.trim() && Number.isFinite(n)) { host({ type: 'answer', value: n }); setV('') } }}>
      <input className={`${inputCls} max-w-48`} type="number" step="any" placeholder="True answer" value={v} onChange={(e) => setV(e.target.value)} />
      <button className="rounded-xl bg-indigo-600 px-4 py-2 font-semibold text-white">Reveal</button>
      {view.answer !== null && <button type="button" onClick={() => host({ type: 'answer', value: null })} className="rounded-xl border border-slate-300 px-4 py-2 dark:border-slate-700">Hide answer</button>}
    </form>
  )
}

function Display({ config, view, big, host }: DisplayProps<GuessConfig, GuessView>) {
  const u = config.unit ? ` ${config.unit}` : ''
  const max = Math.max(1, ...view.bins.map((b) => b.count))
  const lo = view.bins[0]?.from ?? 0
  const hi = view.bins[view.bins.length - 1]?.to ?? 0
  const pos = (v: number) => (hi === lo ? 50 : ((v - lo) / (hi - lo)) * 100)
  const mark = (v: number | null, color: string, label: string) =>
    v !== null && view.bins.length > 0 && (
      <div className="pointer-events-none absolute inset-y-0" style={{ left: `${pos(v)}%` }}>
        <div className={`h-full w-1 -translate-x-1/2 rounded ${color}`} />
        <span className={`absolute -top-1 -translate-x-1/2 -translate-y-full whitespace-nowrap font-semibold ${big ? 'text-3xl' : 'text-xs'}`}>{label}</span>
      </div>
    )
  const showErr = view.mean !== null && view.answer !== null && view.answer !== 0 && view.bins.length > 0
  const errPct = showErr ? (Math.abs(view.mean! - view.answer!) / Math.abs(view.answer!)) * 100 : 0
  const errFrom = showErr ? pos(view.mean!) : 0
  const errTo = showErr ? pos(view.answer!) : 0
  const errRight = errTo >= errFrom
  const head = big ? 14 : 8
  return (
    <div className="flex w-full flex-col gap-6">
      <h2 data-in className={`font-bold ${big ? 'text-6xl' : 'text-xl'}`}>{config.question}</h2>
      <div data-in className={`flex flex-wrap items-baseline gap-x-10 gap-y-2 ${big ? 'text-4xl' : 'text-base'}`}>
        <span>Mean <b className="tabular-nums">{fmt(view.mean)}{u}</b></span>
        <span>Median <b className="tabular-nums">{fmt(view.median)}{u}</b></span>
        <span className="opacity-60"><Num value={view.total} /> guess{view.total === 1 ? '' : 'es'}</span>
      </div>
      <div className={`relative mt-8 ${big ? 'h-96' : 'h-40'}`}>
        <div className="flex h-full items-end gap-1">
          {view.bins.map((b, i) => (
            <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <span className={`tabular-nums opacity-70 ${big ? 'text-3xl' : 'text-xs'}`}>{b.count || ''}</span>
              <div className="w-full rounded-t-lg bg-indigo-500" style={{ height: `${(b.count / max) * 100}%`, minHeight: b.count ? 4 : 0, transition: 'height .5s' }} />
            </div>
          ))}
        </div>
        {mark(view.mean, 'bg-amber-400', 'mean')}
        {mark(view.answer, 'bg-emerald-500', 'answer')}
        {showErr && (
          <div className="pointer-events-none absolute" style={{ left: `${Math.min(errFrom, errTo)}%`, width: `${Math.abs(errTo - errFrom)}%`, top: big ? '12%' : '10%' }}>
            <div className="relative flex items-center" style={{ height: head * 2 }}>
              <div className="h-1 w-full rounded bg-rose-500" />
              <div
                className="absolute"
                style={{
                  top: 0,
                  [errRight ? 'right' : 'left']: 0,
                  borderTop: `${head}px solid transparent`,
                  borderBottom: `${head}px solid transparent`,
                  [errRight ? 'borderLeft' : 'borderRight']: `${head * 1.5}px solid #f43f5e`,
                }}
              />
            </div>
            <div className="absolute left-1/2 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-white/80 px-2 font-bold text-rose-500 dark:bg-slate-900/80" style={{ top: 0 }}>
              <span className={big ? 'text-4xl' : 'text-sm'}>{fmt(errPct)}% error</span>
            </div>
          </div>
        )}
      </div>
      {view.bins.length > 0 && (
        <div className={`flex justify-between tabular-nums opacity-70 ${big ? 'text-3xl' : 'text-xs'}`}><span>{fmt(lo)}</span><span>{fmt(hi)}</span></div>
      )}
      {view.answer !== null && (
        <div data-in className="w-full text-center" style={{ containerType: 'inline-size' }}>
          <div className={`font-semibold uppercase tracking-widest text-slate-400 ${big ? 'text-3xl' : 'text-xs'}`}>Answer</div>
          <div
            className="whitespace-nowrap font-bold leading-tight tabular-nums text-emerald-500"
            style={{ fontSize: `min(${big ? '9rem' : '2.5rem'}, ${(100 / Math.max(1, `${fmt(view.answer)}${u}`.length * 0.62)).toFixed(2)}cqw)` }}
          >
            {fmt(view.answer)}{u}
          </div>
        </div>
      )}
      {host && <HostAnswer view={view} host={host} />}
    </div>
  )
}

function Voter({ config, view, send }: VoterProps<GuessConfig, GuessView, GuessAction>) {
  const [v, setV] = useState('')
  const n = Number(v)
  const ok = v.trim() !== '' && Number.isFinite(n)
  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); if (ok) send({ type: 'guess', value: n }) }}>
      <h2 className="text-2xl font-bold">{config.question}</h2>
      <div className="flex items-center gap-2">
        <input className={`${inputCls} text-2xl`} type="number" inputMode="decimal" step="any" placeholder={view.mine !== null ? String(view.mine) : 'Your guess'} value={v} onChange={(e) => setV(e.target.value)} />
        {config.unit && <span className="text-lg text-slate-500">{config.unit}</span>}
      </div>
      <button disabled={!ok} className="rounded-2xl bg-indigo-600 py-4 text-xl font-bold text-white disabled:opacity-40">{view.mine !== null ? 'Change guess' : 'Submit'}</button>
      {view.mine !== null && <p className="text-center text-slate-500">Your guess: {fmt(view.mine)}{config.unit ? ` ${config.unit}` : ''} ✓</p>}
      {view.answer !== null && <p className="text-center text-xl font-semibold text-emerald-600">Answer: {fmt(view.answer)}{config.unit ? ` ${config.unit}` : ''}</p>}
    </form>
  )
}

export const guessUI: PluginUI = { type: 'guess', icon: GuessIcon, name: 'Estimate', blurb: 'Guess a number; see the spread, mean and median', defaultConfig, ConfigForm, Display, Voter }
