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

/** Big-screen overlay: reactions float up and fade. Transient only (nothing stored or counted). */
export function ReactionStream({ socket }: { socket: AppSocket | null }) {
  const [items, setItems] = useState<{ id: number; emoji: string; x: number }[]>([])
  useEffect(() => {
    if (!socket) return
    const on = (r: { id: number; emoji: string }) => {
      if (reduced()) return
      setItems((all) => [...all.slice(-40), { id: r.id, emoji: r.emoji, x: 5 + Math.random() * 90 }])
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
    socket.emit('reactions:replay')
    return () => { socket.off('reaction', on); socket.off('reaction:replay', replay); timers.forEach(clearTimeout) }
  }, [socket])
  return (
    <div className="pointer-events-none absolute inset-0 z-50 overflow-hidden" aria-hidden>
      {items.map((i) => <Floater key={i.id} {...i} done={() => setItems((all) => all.filter((o) => o.id !== i.id))} />)}
    </div>
  )
}

function Floater({ emoji, x, done }: { emoji: string; x: number; done: () => void }) {
  const el = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const e = el.current
    if (!e) return
    const a = animate(e, {
      translateY: ['0vh', '-100vh'], translateX: ['0vw', `${(Math.random() - 0.5) * 8}vw`],
      opacity: [1, 1, 0], duration: 3200 + Math.random() * 1200, ease: 'outQuad', onComplete: done,
    })
    return () => { a.pause() }
  }, [])
  return <span ref={el} style={{ left: `${x}%` }} className="absolute bottom-0 text-[9vmin] leading-none">{emoji}</span>
}
