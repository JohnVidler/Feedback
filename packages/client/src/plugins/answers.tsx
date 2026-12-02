import { useLayoutEffect, useRef, useState } from 'react'
import { animate } from 'animejs'
import { reduced } from '../components/anim.tsx'
import { ANSWERS_PER_USER, ANSWER_MAX, type AnswersAction, type AnswersConfig, type AnswersHostAction, type AnswersView } from '@feedback/shared'
import { Button, NOTE_COLOURS, inputCls } from '../components/ui.tsx'
import type { ConfigProps, DisplayProps, PluginUI, VoterProps } from './types.ts'
import { AnswersIcon } from './icons.tsx'

const defaultConfig: AnswersConfig = { prompt: '' }

function ConfigForm({ config, onChange }: ConfigProps<AnswersConfig>) {
  return <input className={inputCls} placeholder="Question (e.g. What was the muddiest point?)" value={config.prompt} onChange={(e) => onChange({ prompt: e.target.value })} />
}

type Item = AnswersView['items'][number]

/** The pin: drops onto the note from above when pinned (not on first paint). */
function PinMark({ fresh }: { fresh: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    if (!fresh || !ref.current || reduced()) return
    animate(ref.current, { translateY: [-60, 0], scale: [2.4, 1], rotate: [-40, 0], opacity: [0, 1], duration: 450, ease: 'inQuad' })
  }, [fresh])
  return <span aria-label="pinned" className="absolute -top-3 right-2 text-2xl">📌</span>
}

function Cards({ items, big }: { items: Item[]; big: boolean }) {
  const root = useRef<HTMLUListElement>(null)
  const settled = useRef(false) // false until after first paint: no entry/pin animation for what's already there
  const seen = useRef(new Set<number>())
  const slots = useRef(new Map<number, { slot: number; jx: number; jy: number }>())
  const cols = big ? 4 : 2, rows = big ? 3 : 4
  const [prevItems, setPrevItems] = useState(items)
  const [leaving, setLeaving] = useState(new Map<number, { item: Item; index: number }>())

  // Notes that vanished from the view (deleted/reset) stay in place as ghosts until their drop animation ends.
  if (items !== prevItems) {
    setPrevItems(items)
    if (!reduced()) {
      const now = new Set(items.map((i) => i.id))
      const gone = prevItems.map((item, index) => ({ item, index })).filter((g) => !now.has(g.item.id) && !leaving.has(g.item.id))
      if (gone.length || [...leaving.keys()].some((id) => now.has(id))) {
        const next = new Map([...leaving].filter(([id]) => !now.has(id)))
        for (const g of gone) next.set(g.item.id, g)
        setLeaving(next)
      }
    }
  }

  const list: (Item & { ghost?: boolean })[] = [...items]
  for (const g of leaving.values()) list.push({ ...g.item, ghost: true })

  // Fixed board of cols×rows slots. New notes take a random free slot; once full they land on a random
  // occupied one (jittered) and overlap. Assignments are sticky so nothing else moves.
  const book = slots.current
  const live = new Set(list.map((i) => i.id))
  for (const id of book.keys()) if (!live.has(id)) book.delete(id)
  const taken = new Set([...book.values()].map((v) => v.slot))
  for (const n of [...list].sort((x, y) => x.id - y.id)) {
    if (book.has(n.id)) continue
    const free = Array.from({ length: cols * rows }, (_, i) => i).filter((i) => !taken.has(i))
    const slot = free.length ? free[Math.floor(Math.random() * free.length)] : Math.floor(Math.random() * cols * rows)
    taken.add(slot)
    const j = free.length ? 3 : 14 // % of a slot: gentle scatter, more when stacking
    book.set(n.id, { slot, jx: (Math.random() - 0.5) * j, jy: (Math.random() - 0.5) * j })
  }
  const shown = list
  const p = (id: number) => book.get(id)!
  const anyPinned = items.some((i) => i.pinned)

  useLayoutEffect(() => {
    const ul = root.current
    if (!ul) return
    const rm = reduced()
    ul.querySelectorAll<HTMLElement>('[data-note]').forEach((el) => {
      const id = Number(el.dataset.note)
      if (el.dataset.ghost) {
        if (el.dataset.dropped) return
        el.dataset.dropped = '1'
        animate(el, {
          translateY: [{ to: -14, duration: 120, ease: 'outQuad' }, { to: window.innerHeight, duration: 750, ease: 'inQuad' }],
          rotate: [0, ((id % 2) * 2 - 1) * 40], opacity: [1, 0], duration: 870,
          onComplete: () => setLeaving((m) => { const n = new Map(m); n.delete(id); return n }),
        })
        return
      }
      if (!seen.current.has(id)) {
        seen.current.add(id)
        if (settled.current && !rm) {
          // fly in from above, then press down onto the board
          animate(el, {
            translateY: [-window.innerHeight * 0.3, 0], rotate: [-25, 0], scale: [1.6, 1.12], opacity: [0, 1], duration: 450, ease: 'inQuad',
            onComplete: () => { animate(el, { scale: [1.12, 1], duration: 220, ease: 'outBack' }) },
          })
        }
      }
    })
    settled.current = true
  })

  return (
    <div className="-m-8 overflow-clip p-8">{/* clips notes that overhang/fly so they can't change the scrollable size (Fit rescales on it); padding keeps shadows/pins visible */}
    <ul ref={root} className={`relative w-full ${big ? 'h-[56vh]' : 'h-[26rem]'}`}>
      {shown.map((a) => (
        <li
          key={a.id} data-in data-note={a.id} data-ghost={a.ghost ? '1' : undefined}
          style={{
            rotate: `${((a.id * 37) % 7) - 3}deg`,
            left: `${((p(a.id).slot % cols) / cols) * 100 + p(a.id).jx}%`, top: `${(Math.floor(p(a.id).slot / cols) / rows) * 100 + p(a.id).jy}%`,
            width: `${100 / cols - 2}%`, minHeight: `${100 / rows - 3}%`,
            zIndex: a.ghost ? 30 : a.pinned ? 20 : 1 + (a.id % 15),
          }}
          className={`absolute flex items-center justify-center note p-4 text-center font-note leading-tight text-slate-900 shadow-xl transition-[scale,opacity] duration-500 ${a.ghost ? 'pointer-events-none' : ''} ${big ? 'text-4xl' : 'text-xl'} ${NOTE_COLOURS[a.id % NOTE_COLOURS.length]} note-${a.id % 3} ${a.pinned ? 'scale-110 ring-4 ring-amber-500' : anyPinned ? 'scale-90 opacity-70' : ''}`}
        >
          {a.pinned && <PinMark fresh={settled.current} />}
          <span className="break-words">{a.text}</span>
        </li>
      ))}
    </ul>
    </div>
  )
}

/** Presenter list: every note, one per row, so none can hide behind another. */
function NoteList({ items, host }: { items: Item[]; host: (a: AnswersHostAction) => void }) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((a) => (
        <li key={a.id} data-in className={`relative flex items-center gap-3 note p-3 text-center text-base font-semibold leading-tight text-slate-900 shadow-md ${NOTE_COLOURS[a.id % NOTE_COLOURS.length]} note-${a.id % 3} ${a.pinned ? 'ring-4 ring-amber-500' : ''}`}>
          {a.pinned && <span aria-label="pinned" className="text-xl">📌</span>}
          <span className="min-w-0 flex-1 break-words">{a.text}</span>
          <span className="flex shrink-0 gap-2 text-sm font-normal">
            <button className="rounded-lg border border-slate-700 px-2 py-0.5" onClick={() => host({ type: 'pin', id: a.id })}>{a.pinned ? 'Unpin' : 'Pin'}</button>
            <button className="rounded-lg border border-rose-600 px-2 py-0.5 text-rose-700" onClick={() => host({ type: 'delete', id: a.id })}>Delete</button>
          </span>
        </li>
      ))}
    </ul>
  )
}

function Display({ config, view, big, host }: DisplayProps<AnswersConfig, AnswersView>) {
  return (
    <div className="flex w-full flex-col gap-6">
      <h2 data-in className={`font-bold ${big ? 'text-6xl' : 'text-xl'}`}>{config.prompt}</h2>
      {view.items.length ? (host && !big ? <NoteList items={view.items} host={host} /> : <Cards items={view.items} big={big} />) : <p className={`opacity-60 ${big ? 'text-4xl' : ''}`}>Waiting for answers…</p>}
    </div>
  )
}

function Voter({ config, view, send }: VoterProps<AnswersConfig, AnswersView, AnswersAction>) {
  const [text, setText] = useState('')
  const left = ANSWERS_PER_USER - view.mine
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-2xl font-bold">{config.prompt}</h2>
      {left > 0 ? (
        <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { send({ type: 'submit', text }); setText('') } }}>
          <textarea className={inputCls} rows={3} maxLength={ANSWER_MAX} placeholder="Type your answer…" value={text} onChange={(e) => setText(e.target.value)} />
          <Button disabled={!text.trim()}>Send</Button>
          <p className="text-center text-sm text-slate-500">{left} answer{left === 1 ? '' : 's'} left</p>
        </form>
      ) : <p className="text-center text-slate-500">Thanks — you’ve sent {ANSWERS_PER_USER} ✓</p>}
      {view.items.length > 0 && <Cards items={view.items} big={false} />}
    </div>
  )
}

export const answersUI: PluginUI = { type: 'answers', icon: AnswersIcon, name: 'Short answers', blurb: 'Free-text answers shown as cards; host can pin or delete', defaultConfig, ConfigForm, Display, Voter }
