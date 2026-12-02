import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { animate } from 'animejs'
import { REACTION_EMOJIS } from '@feedback/shared'
import type { AppSocket } from '../net.ts'
import { reduced } from './anim.tsx'

/** Voter-side emoji selector, shown on every voter display while the presenter has reactions on. */
export function ReactionBar({ onSend }: { onSend: (emoji: string) => void }) {
  return (
    <div role="group" aria-label="Send a reaction" className="sticky bottom-0 -mx-4 flex flex-wrap justify-center gap-1 border-t border-slate-200 bg-white/90 px-2 py-2 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
      {REACTION_EMOJIS.map((e) => (
        <button key={e} aria-label={`React ${e}`} onClick={() => onSend(e)} className="size-11 rounded-xl text-2xl transition active:scale-125 hover:bg-slate-100 dark:hover:bg-slate-800">{e}</button>
      ))}
    </div>
  )
}

/** Big-screen overlay: reactions float up through the bottom third and fade out linearly. Transient only (nothing stored or counted). */
export function ReactionStream({ socket, anchor = false }: { socket: AppSocket | null; anchor?: boolean }) {
  const [items, setItems] = useState<{ id: number; emoji: string; x: number; reach: number }[]>([])
  const origin = useRef<HTMLSpanElement>(null)
  // Anchored variant: free space to the right of the switch up to the next control (or the toolbar edge), measured at spawn.
  const reachNow = () => {
    const o = origin.current?.getBoundingClientRect()
    const sw = origin.current?.parentElement
    if (!o || !sw) return 120
    const next = sw.nextElementSibling?.getBoundingClientRect()
    const row = sw.parentElement?.getBoundingClientRect()
    const sameRow = next && Math.abs(next.top + next.height / 2 - o.top) < o.height + 20
    const limit = sameRow ? next.left : row ? row.right : o.left + 160
    return Math.max(24, Math.min(240, limit - o.left - 16))
  }
  useEffect(() => {
    if (!socket) return
    const on = (r: { id: number; emoji: string }) => {
      if (reduced()) return
      setItems((all) => [...all.slice(-40), { id: r.id, emoji: r.emoji, x: 5 + Math.random() * 90, reach: anchor ? reachNow() : 0 }])
    }
    // Replayed entries keep their relative timing: delay = (oldest age - own age); anything expired is skipped server-side.
    const timers = new Set<ReturnType<typeof setTimeout>>()
    const replay = (rs: { id: number; emoji: string; age: number }[]) => {
      if (reduced()) return
      const top = Math.max(...rs.map((r) => r.age))
      for (const r of rs) {
        const t = setTimeout(() => { timers.delete(t); on(r) }, top - r.age)
        timers.add(t)
      }
    }
    socket.on('reaction', on)
    socket.on('reaction:replay', replay)
    if (!anchor) socket.emit('reactions:replay')
    return () => { socket.off('reaction', on); socket.off('reaction:replay', replay); timers.forEach(clearTimeout) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, anchor])
  if (anchor) {
    // Small variant for the manager toolbar: emojis rise from the switch and are fully transparent before the end of a short path.
    return (
      <span ref={origin} className="pointer-events-none absolute left-full top-1/2 z-30 size-0" aria-hidden>
        {items.map((i) => <Floater key={i.id} {...i} x={0} small done={() => setItems((all) => all.filter((o) => o.id !== i.id))} />)}
      </span>
    )
  }
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-50 h-1/2 overflow-hidden" aria-hidden>
      {items.map((i) => <Floater key={i.id} {...i} done={() => setItems((all) => all.filter((o) => o.id !== i.id))} />)}
    </div>
  )
}

function Floater({ emoji, x, reach = 0, small = false, done }: { emoji: string; x: number; reach?: number; small?: boolean; done: () => void }) {
  const el = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const e = el.current
    if (!e) return
    if (small) {
      // Drift right along the toolbar by at most `reach` px (space up to the next control), fading linearly to 0 on arrival.
      const d = 1800 + Math.random() * 600
      const a = animate(e, {
        translateX: [0, reach * (0.8 + Math.random() * 0.2)], translateY: [0, (Math.random() - 0.5) * 16],
        opacity: [{ from: 1, to: 0, duration: d, ease: 'linear' }], scale: [{ from: 1, to: 0.6, duration: d, ease: 'linear' }],
        duration: d, ease: 'outQuad', onComplete: done,
      })
      return () => { a.pause() }
    }
    const d = 3200 + Math.random() * 1200
    const a = animate(e, {
      translateY: ['0vh', '-30vh'], translateX: ['0vw', `${(Math.random() - 0.5) * 8}vw`],
      // Hold fully visible for the first 30 %, then a steady linear fade to the end.
      opacity: [{ from: 1, to: 1, duration: d * 0.3, ease: 'linear' }, { to: 0, duration: d * 0.7, ease: 'linear' }],
      // Shrink to 60 % over the same fading phase.
      scale: [{ from: 1, to: 1, duration: d * 0.3, ease: 'linear' }, { to: 0.6, duration: d * 0.7, ease: 'linear' }],
      duration: d, ease: 'outQuad', onComplete: done,
    })
    return () => { a.pause() }
  }, [])
  return <span ref={el} style={{ left: `${x}%` }} className={`absolute leading-none ${small ? 'top-0 -translate-y-1/2 text-xl' : 'bottom-0 text-[9vmin]'}`}>{emoji}</span>
}
