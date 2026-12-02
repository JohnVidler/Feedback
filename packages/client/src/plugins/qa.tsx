import { useLayoutEffect, useRef, useState } from 'react'
import type { QaAction, QaConfig, QaHostAction, QaView } from '@feedback/shared'
import { Num, reduced, useFlip } from '../components/anim.tsx'
import { Button, inputCls } from '../components/ui.tsx'
import type { ConfigProps, DisplayProps, PluginUI, VoterProps } from './types.ts'
import { QaIcon } from './icons.tsx'

const defaultConfig: QaConfig = { prompt: '' }

function ConfigForm({ config, onChange }: ConfigProps<QaConfig>) {
  return <input className={inputCls} placeholder="Prompt (e.g. Any questions?)" value={config.prompt} onChange={(e) => onChange({ ...config, prompt: e.target.value })} />
}

type Q = QaView['questions'][number]
interface Leaving { q: Q; top: boolean; left: number; y: number; w: number; h: number; drop: number }

function Row({ q, big, top, host }: { q: Q; big: boolean; top: boolean; host?: (a: QaHostAction) => void }) {
  return (
    <div className={`flex items-center justify-between gap-4 rounded-xl bg-slate-200 dark:bg-slate-800 ${q.answered ? 'opacity-50' : ''} ${big ? (top ? 'p-8 text-6xl font-bold ring-4 ring-indigo-500' : 'p-5 text-3xl') : 'p-3'}`}>
      <span className={q.answered ? 'line-through' : ''}>{q.text}</span>
      <span className="flex shrink-0 items-center gap-3">
        <b className="tabular-nums">▲ <Num value={q.votes} /></b>
        {host && (
          <>
            <button className="rounded-lg bg-emerald-600 px-2 py-1 text-sm font-semibold text-white" onClick={() => host({ type: 'answer', id: q.id })}>{q.answered ? 'Reopen' : 'Answered'}</button>
            <button className="rounded-lg bg-red-600 px-2 py-1 text-sm font-semibold text-white" onClick={() => { if (confirm(`Hide “${q.text}”?`)) host({ type: 'hide', id: q.id }) }}>Hide</button>
          </>
        )}
      </span>
    </div>
  )
}

/** An answered question, knocked sideways off the board: it tips and falls out of the bottom of the screen. */
function Falling({ item, big, onDone }: { item: Leaving; big: boolean; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const dir = item.q.id % 2 ? 1 : -1
    let done = false
    const finish = () => { if (!done) { done = true; onDone() } }
    try {
      const a = el.animate([
        { transform: 'translate(0,0) rotate(0deg)', easing: 'ease-out' },
        { transform: `translate(${dir * 16}px,-12px) rotate(${dir * 5}deg)`, offset: 0.2, easing: 'cubic-bezier(.55,0,1,.45)' },
        { transform: `translate(${dir * 40}px,${item.drop}px) rotate(${dir * 24}deg)` },
      ], { duration: 1000, fill: 'forwards' })
      a.onfinish = finish
      a.oncancel = finish
    } catch { finish() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute z-10 will-change-transform" style={{ left: item.left, top: item.y, width: item.w, height: item.h }}>
      <Row q={item.q} big={big} top={item.top} />
    </div>
  )
}

function Display({ config, view, big, host }: DisplayProps<QaConfig, QaView>) {
  const list = useFlip<HTMLDivElement>([view.questions])
  // big screen: answered questions leave the board (they fall off); presenter keeps them struck through
  const open = view.questions.filter((q) => !q.answered)
  const shown = big ? open.slice(0, 8) : view.questions // presenter keeps answered ones, struck out
  const seen = useRef(new Map<number, { q: Q; top: boolean; rect: DOMRect }>())
  const rows = useRef(new Map<number, HTMLDivElement>())
  const [leaving, setLeaving] = useState<Leaving[]>([])

  useLayoutEffect(() => {
    const root = list.current
    if (root) {
      const rr = root.getBoundingClientRect()
      const k = root.offsetWidth ? rr.width / root.offsetWidth : 1
      const gone = view.questions.filter((q) => q.answered && seen.current.has(q.id))
      if (big && gone.length && !reduced()) {
        const items = gone.map((q) => {
          const p = seen.current.get(q.id)!
          return { q: p.q, top: p.top, left: (p.rect.left - rr.left) / k, y: (p.rect.top - rr.top) / k, w: p.rect.width / k, h: p.rect.height / k, drop: (window.innerHeight - rr.top) / k + 300 }
        })
        setLeaving((l) => [...l, ...items])
      }
    }
    seen.current = new Map(shown.map((q) => [q.id, { q, top: big && q.id === open[0]?.id, rect: rows.current.get(q.id)?.getBoundingClientRect() ?? new DOMRect() }]))
  }, [view.questions])

  return (
    <div ref={list} className="relative flex w-full flex-col gap-4">
      <h2 data-in className={`font-bold ${big ? 'text-5xl opacity-70' : 'text-xl'}`}>{config.prompt}</h2>
      {shown.length === 0 && <p className={`opacity-60 ${big ? 'text-4xl' : ''}`}>Waiting for questions…</p>}
      {shown.map((q) => (
        <div key={q.id} data-flip={q.id} ref={(el) => { if (el) rows.current.set(q.id, el); else rows.current.delete(q.id) }}>
          <Row q={q} big={big} top={big && q.id === open[0]?.id} host={host as ((a: QaHostAction) => void) | undefined} />
        </div>
      ))}
      {leaving.map((it) => <Falling key={it.q.id} item={it} big={big} onDone={() => setLeaving((l) => l.filter((x) => x !== it))} />)}
    </div>
  )
}

function Voter({ config, view, send }: VoterProps<QaConfig, QaView, QaAction>) {
  const [text, setText] = useState('')
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-2xl font-bold">{config.prompt}</h2>
      {view.left > 0 ? (
        <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) send({ type: 'ask', text }); setText('') }}>
          <input className={inputCls} maxLength={200} placeholder="Ask a question…" value={text} onChange={(e) => setText(e.target.value)} />
          <Button disabled={!text.trim()}>Ask anonymously</Button>
        </form>
      ) : <p className="text-sm text-slate-500">You’ve used all your questions — upvote others below.</p>}
      <ul className="flex flex-col gap-2">
        {view.questions.map((q) => (
          <li key={q.id} className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${q.answered ? 'opacity-50' : ''} ${q.mine ? 'border-indigo-500' : 'border-slate-300 dark:border-slate-700'}`}>
            <span className="text-lg">{q.text}{q.mine && <em className="ml-2 text-sm text-slate-500">(yours)</em>}{q.answered && <em className="ml-2 text-sm text-emerald-600">answered</em>}</span>
            <span className="flex items-center gap-3">
              <b className="tabular-nums">{q.votes}</b>
              {!q.mine && <button className={`rounded-lg px-3 py-2 font-semibold text-white active:scale-95 ${q.upvoted ? 'bg-emerald-600' : 'bg-indigo-600'}`} onClick={() => send({ type: 'up', id: q.id })}>{q.upvoted ? '✓' : '▲'}</button>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export const qaUI: PluginUI = { type: 'qa', icon: QaIcon, name: 'Q&A', blurb: 'Anonymous questions, upvoted by the room', defaultConfig, ConfigForm, Display, Voter }
