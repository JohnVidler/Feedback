import { useLayoutEffect, useRef, useState } from 'react'
import { animate } from 'animejs'
import type { IdeasAction, IdeasConfig, IdeasHostAction, IdeasView } from '@feedback/shared'
import { Num, reduced, useFlip, useGlide } from '../components/anim.tsx'
import { Button, inputCls } from '../components/ui.tsx'
import type { ConfigProps, DisplayProps, PluginUI, VoterProps } from './types.ts'
import { IdeasIcon } from './icons.tsx'

const defaultConfig: IdeasConfig = { prompt: '', display: 'list', top: 10 }

function ConfigForm({ config, onChange }: ConfigProps<IdeasConfig>) {
  const seg = (on: boolean) => `flex-1 rounded-lg border px-3 py-2 font-semibold ${on ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 dark:border-slate-700'}`
  return (
    <div className="flex flex-col gap-3">
      <input className={inputCls} placeholder="Prompt (e.g. What should we cover next?)" value={config.prompt} onChange={(e) => onChange({ ...config, prompt: e.target.value })} />
      <div className="flex gap-2" role="group" aria-label="Big screen layout">
        <button type="button" className={seg(config.display === 'list')} onClick={() => onChange({ ...config, display: 'list' })}>Ranked list</button>
        <button type="button" className={seg(config.display === 'notes')} onClick={() => onChange({ ...config, display: 'notes' })}>Sticky notes</button>
      </div>
      <label className="flex items-center justify-between gap-3">Show top on big screen
        <input type="number" min={3} max={30} className={`${inputCls} w-24`} value={config.top} onChange={(e) => onChange({ ...config, top: Number(e.target.value) || 10 })} />
      </label>
    </div>
  )
}

function Fill({ pct }: { pct: number }) {
  const ref = useGlide<HTMLDivElement>(pct)
  return <div ref={ref} className="absolute inset-y-0 left-0 bg-indigo-500/40" />
}

type Point = IdeasView['points'][number]

/** Fade out with rank so unlimited points never crowd the screen. */
const fade = (rank: number, n: number) => (n <= 1 ? 1 : 1 - 0.7 * (rank / (n - 1)) ** 1.5)

function DeleteButton({ p, host }: { p: Point; host?: (a: IdeasHostAction) => void }) {
  if (!host) return null
  return (
    <button
      className="shrink-0 rounded-lg bg-red-600 px-2 py-1 text-sm font-semibold text-white active:scale-95"
      title="Delete — frees all its votes (and its author) to be used again"
      onClick={() => { if (confirm(`Delete “${p.text}”? Its ${p.votes} vote(s) will be freed so people can vote again.`)) host({ type: 'delete', id: p.id }) }}
    >Delete</button>
  )
}

/** Remember last vote counts; when one rises, fly a dot to that note (from a note that lost one, else from off-screen). */
function useVoteFlights(points: Point[], root: React.RefObject<HTMLElement | null>) {
  const prev = useRef<Map<number, number> | null>(null)
  useLayoutEffect(() => {
    const before = prev.current
    prev.current = new Map(points.map((p) => [p.id, p.votes]))
    const host = root.current
    if (!before || !host || reduced()) return
    const centre = (id: number) => {
      const r = host.querySelector(`[data-note="${id}"]`)?.getBoundingClientRect()
      return r && { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    }
    const sources = points.filter((p) => (before.get(p.id) ?? p.votes) > p.votes).flatMap((p) => Array<number>((before.get(p.id) ?? 0) - p.votes).fill(p.id))
    for (const p of points) {
      const gained = p.votes - (before.get(p.id) ?? 0)
      const to = centre(p.id)
      if (!to || gained <= 0 || !before.has(p.id)) continue
      for (let i = 0; i < Math.min(gained, 6); i++) {
        const from = (sources.length && centre(sources.shift()!)) || edgePoint()
        const dot = document.createElement('div')
        dot.className = 'pointer-events-none fixed left-0 top-0 z-50 h-6 w-6 rounded-full bg-yellow-300 shadow-[0_0_24px_8px_rgba(253,224,71,.7)]'
        document.body.appendChild(dot)
        animate(dot, {
          translateX: [from.x - 12, to.x - 12], translateY: [from.y - 12, to.y - 12],
          scale: [0.6, 1.4, 0.2], opacity: [1, 1, 0], duration: 900, delay: i * 120, ease: 'inOutQuad',
          onComplete: () => dot.remove(),
        })
        animate(`[data-note="${p.id}"]`, { scale: [1, 1.12, 1], duration: 450, delay: 800 + i * 120, ease: 'outBack' })
      }
    }
  }, [points, root])
}

function edgePoint() {
  const w = innerWidth, h = innerHeight, t = Math.random()
  switch (Math.floor(Math.random() * 4)) {
    case 0: return { x: t * w, y: -20 }
    case 1: return { x: t * w, y: h + 20 }
    case 2: return { x: -20, y: t * h }
    default: return { x: w + 20, y: t * h }
  }
}

const COLOURS = ['bg-yellow-200', 'bg-pink-200', 'bg-sky-200', 'bg-lime-200', 'bg-orange-200', 'bg-violet-200']

function Notes({ config, view }: { config: IdeasConfig; view: IdeasView }) {
  const shown = view.points.slice(0, config.top)
  const max = Math.max(1, ...shown.map((p) => p.votes))
  const root = useFlip<HTMLDivElement>([view.points])
  useVoteFlights(shown, root)
  return (
    <div ref={root} className="flex w-full flex-col gap-[3vmin]">
      <h2 data-in className="text-6xl font-bold">{config.prompt}</h2>
      <div className="flex w-full flex-wrap items-center justify-center gap-[2vmin]">
      {shown.length === 0 && <p className="text-4xl opacity-60">Waiting for points…</p>}
      {shown.map((p, i) => {
        const size = 16 + 22 * Math.sqrt(p.votes / max) // vmin: area grows with votes
        return (
          <div
            key={p.id} data-flip={p.id} data-note={p.id}
            className={`flex flex-col justify-between rounded-sm p-[1.5vmin] font-semibold text-slate-900 shadow-xl transition-[width,height,font-size,opacity] duration-700 ease-out ${COLOURS[p.id % COLOURS.length]}`}
            style={{ width: `${size}vmin`, minHeight: `${size * 0.8}vmin`, fontSize: `${size * 0.14}vmin`, opacity: fade(i, shown.length), rotate: `${((p.id * 37) % 7) - 3}deg` }}
          >
            <span className="break-words leading-tight">{p.text}</span>
            <span className="self-end font-black tabular-nums opacity-70" style={{ fontSize: '1.6em' }}>▲ <Num value={p.votes} /></span>
          </div>
        )
      })}
      </div>
    </div>
  )
}

function Display(props: DisplayProps<IdeasConfig, IdeasView>) {
  return props.big && props.config.display === 'notes' ? <Notes config={props.config} view={props.view} /> : <RankedList {...props} />
}

function RankedList({ config, view, big, host }: DisplayProps<IdeasConfig, IdeasView>) {
  const shown = big ? view.points.slice(0, config.top ?? 8) : view.points
  const max = Math.max(1, ...view.points.map((p) => p.votes))
  const list = useFlip<HTMLDivElement>([view.points])
  return (
    <div ref={list} className="flex w-full flex-col gap-5">
      <h2 data-in className={`font-bold ${big ? 'text-6xl' : 'text-xl'}`}>{config.prompt}</h2>
      {shown.length === 0 && <p className={`opacity-60 ${big ? 'text-4xl' : ''}`}>Waiting for points…</p>}
      {shown.map((p, i) => (
        <div key={p.id} data-flip={p.id} style={big ? { opacity: fade(i, shown.length) } : undefined} className="relative overflow-hidden rounded-xl bg-slate-200 dark:bg-slate-800">
          <Fill pct={(p.votes / max) * 100} />
          <div className={`relative flex items-center justify-between gap-4 ${big ? 'p-6 text-4xl' : 'p-3'}`}>
            <span>{p.text}</span>
            <span className="flex items-center gap-3">
              <b className="tabular-nums"><Num value={p.votes} /></b>
              <DeleteButton p={p} host={host} />
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}

function Voter({ config, view, send }: VoterProps<IdeasConfig, IdeasView, IdeasAction>) {
  const [text, setText] = useState('')
    return (
    <div className="flex flex-col gap-4">
      <h2 className="text-2xl font-bold">{config.prompt}</h2>
      {view.role === 'none' && (
        <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) send({ type: 'submit', text }); setText('') }}>
          <input className={inputCls} maxLength={140} placeholder="Raise your own point…" value={text} onChange={(e) => setText(e.target.value)} />
          <Button disabled={!text.trim()}>Submit my point</Button>
          <p className="text-center text-sm text-slate-500">…or back one below. You can only do one.</p>
        </form>
      )}
      {view.role === 'author' && <p className="rounded-xl bg-emerald-100 p-3 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100">Your point is in ✓</p>}
      {view.role === 'voter' && <p className="rounded-xl bg-emerald-100 p-3 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100">Vote recorded ✓ — back a different point to change it</p>}
      <ul className="flex flex-col gap-2">
        {view.points.map((p) => (
          <li key={p.id} className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${p.mine ? 'border-indigo-500' : 'border-slate-300 dark:border-slate-700'}`}>
            <span className="text-lg">{p.text}{p.mine && <em className="ml-2 text-sm text-slate-500">(yours)</em>}</span>
            <span className="flex items-center gap-3">
              <b className="tabular-nums">{p.votes}</b>
              {view.role !== 'author' && (
                <button className={`rounded-lg px-3 py-2 font-semibold active:scale-95 ${view.myVote === p.id ? 'bg-emerald-600 text-white' : 'bg-indigo-600 text-white'}`} disabled={view.myVote === p.id} onClick={() => send({ type: 'promote', id: p.id })}>
                  {view.myVote === p.id ? '✓' : '▲'}
                </button>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export const ideasUI: PluginUI = { type: 'ideas', icon: IdeasIcon, name: 'Raise or back a point', blurb: 'Each person either raises a point or backs someone else’s', defaultConfig, ConfigForm, Display, Voter }
