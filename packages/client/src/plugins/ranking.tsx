import { useEffect, useRef, useState } from 'react'
import type { RankingAction, RankingConfig, RankingView } from '@feedback/shared'
import { Num } from '../components/anim.tsx'
import { inputCls } from '../components/ui.tsx'
import type { ConfigProps, DisplayProps, PluginUI, VoterProps } from './types.ts'
import { RankingIcon } from './icons.tsx'

const defaultConfig: RankingConfig = { question: '', items: ['', '', ''] }

function ConfigForm({ config, onChange }: ConfigProps<RankingConfig>) {
  return (
    <div className="space-y-3">
      <input className={inputCls} placeholder="Question (e.g. Best topic for next week?)" value={config.question} onChange={(e) => onChange({ ...config, question: e.target.value })} />
      <textarea className={inputCls} rows={5} placeholder="3 to 5 items, one per line" value={config.items.join('\n')} onChange={(e) => onChange({ ...config, items: e.target.value.split('\n') })} />
    </div>
  )
}

function Display({ config, view, big }: DisplayProps<RankingConfig, RankingView>) {
  return (
    <div className="flex w-full flex-col gap-6">
      <h2 data-in className={`font-bold ${big ? 'text-6xl' : 'text-xl'}`}>{config.question}</h2>
      <ol className={`flex flex-col ${big ? 'gap-4' : 'gap-2'}`}>
        {view.items.map((it, pos) => (
          <li key={it.index} data-in className={`flex items-center gap-4 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70 ${big ? 'px-8 py-5 text-5xl' : 'px-4 py-3 text-lg'}`}>
            <span className="w-[1.5em] font-bold opacity-50">{pos + 1}</span>
            <span className="flex-1 font-semibold">{config.items[it.index]}</span>
            <span className={`opacity-60 ${big ? 'text-3xl' : 'text-sm'}`}>{view.total ? <>avg rank <Num value={Math.round(it.avg * 10) / 10} /></> : '–'}</span>
          </li>
        ))}
      </ol>
      <p data-in className={`mt-4 text-center opacity-40 ${big ? 'text-3xl' : 'text-sm'}`}><Num value={view.total} /> ranking{view.total === 1 ? '' : 's'}</p>
    </div>
  )
}

function Voter({ config, view, send }: VoterProps<RankingConfig, RankingView, RankingAction>) {
  const n = config.items.length
  const initial = () => view.mine ?? config.items.map((_, i) => i)
  const [order, setOrder] = useState<number[]>(initial)
  const [dirty, setDirty] = useState(!view.mine)
  const [drag, setDrag] = useState<number | null>(null)
  const rows = useRef<(HTMLLIElement | null)[]>([])

  useEffect(() => { if (view.mine && !dirty) setOrder(view.mine) }, [view.mine, dirty])

  const move = (from: number, to: number) => {
    if (to < 0 || to >= n || from === to) return
    setOrder((o) => { const c = o.slice(); const [x] = c.splice(from, 1); c.splice(to, 0, x); return c })
    setDirty(true)
  }
  const onMove = (e: React.PointerEvent) => {
    if (drag === null) return
    const y = e.clientY
    let to = drag
    rows.current.forEach((el, i) => { if (el) { const r = el.getBoundingClientRect(); if (y >= r.top && y < r.bottom) to = i } })
    if (to !== drag) { move(drag, to); setDrag(to) }
  }
  const submit = () => { send({ type: 'rank', order }); setDirty(false) }
  const btn = 'h-11 w-11 rounded-xl border border-slate-300 text-xl leading-none transition active:scale-95 disabled:opacity-30 dark:border-slate-700'

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-2xl font-bold">{config.question}</h2>
      <p className="text-slate-500">Drag the handle (or use the arrows) to put your favourite first.</p>
      <ol className="flex flex-col gap-2" onPointerMove={onMove} onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)}>
        {order.map((item, pos) => (
          <li key={item} ref={(el) => { rows.current[pos] = el }} className={`flex items-center gap-2 rounded-2xl border-2 bg-white px-3 py-2 dark:bg-slate-900 ${drag === pos ? 'border-indigo-600 shadow-lg' : 'border-slate-300 dark:border-slate-700'}`}>
            <span className="w-6 text-center font-bold text-slate-400">{pos + 1}</span>
            <span className="flex-1 text-lg font-semibold">{config.items[item]}</span>
            <button type="button" aria-label="Move up" disabled={pos === 0} onClick={() => move(pos, pos - 1)} className={btn}>↑</button>
            <button type="button" aria-label="Move down" disabled={pos === n - 1} onClick={() => move(pos, pos + 1)} className={btn}>↓</button>
            <span role="presentation" aria-hidden onPointerDown={(e) => { e.preventDefault(); setDrag(pos) }} className="flex h-11 w-9 cursor-grab touch-none select-none items-center justify-center text-2xl text-slate-400">⠿</span>
          </li>
        ))}
      </ol>
      <button type="button" onClick={submit} disabled={!dirty} className="rounded-2xl bg-indigo-600 px-5 py-4 text-xl font-semibold text-white transition active:scale-[.98] disabled:opacity-40">
        {view.mine ? 'Update my ranking' : 'Submit ranking'}
      </button>
      {view.mine && !dirty && <p className="text-center text-slate-500">Ranking recorded ✓ — reorder to change it</p>}
    </div>
  )
}

export const rankingUI: PluginUI = { type: 'ranking', icon: RankingIcon, name: 'Ranking', blurb: 'Order 3 to 5 items; combined by average rank', defaultConfig, ConfigForm, Display, Voter }
