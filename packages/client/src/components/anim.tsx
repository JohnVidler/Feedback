import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { animate, stagger, utils } from 'animejs'

/** Shared motion vocabulary (anime.js). All of it collapses to instant under prefers-reduced-motion. */
export const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
export const EASE = 'outExpo'
const DUR = 700

/** Animate a number toward `value`; returns the current (fractional) tween value. */
export function useTween(value: number, duration = DUR): number {
  const [v, setV] = useState(value)
  const cur = useRef({ v: value })
  useEffect(() => {
    if (reduced()) { cur.current.v = value; setV(value); return }
    const a = animate(cur.current, { v: value, duration, ease: EASE, onUpdate: () => setV(cur.current.v) })
    return () => { a.pause() }
  }, [value, duration])
  return v
}

/** Tween a vector of numbers (e.g. pie slices) from its previous value to the new one. */
export function useTweenArray(values: number[], duration = DUR): number[] {
  const key = values.join(',')
  const from = useRef(values)
  const [out, setOut] = useState(values)
  useEffect(() => {
    const start = from.current, end = values
    if (reduced()) { from.current = end; setOut(end); return }
    const p = { t: 0 }
    const a = animate(p, {
      t: 1, duration, ease: EASE,
      onUpdate: () => { const cur = end.map((e, i) => (start[i] ?? 0) + (e - (start[i] ?? 0)) * p.t); from.current = cur; setOut(cur) },
      onComplete: () => { from.current = end; setOut(end) },
    })
    return () => { a.pause() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, duration])
  return out
}

/** Integer that counts up/down smoothly. */
export function Num({ value }: { value: number }) {
  return <>{Math.round(useTween(value, 500))}</>
}

const ROLL_LH = 1.1 // em per strip cell
/** Strip cells: 0 = blank, 1–9, 10 = "0". Leading zeros sit on the blank cell, so rolling to zero ends on an empty tile. */
const ROLL_CELLS = ['', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0']

function RollDigit({ cell }: { cell: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const cur = useRef({ y: cell })
  const set = (y: number) => { if (ref.current) ref.current.style.transform = `translateY(${-y * ROLL_LH}em)` }
  useLayoutEffect(() => {
    const from = cur.current.y
    if (from === cell) { set(cell); return }
    if (reduced()) { cur.current.y = cell; set(cell); return }
    const a = animate(cur.current, { y: cell, duration: 250 + 90 * Math.min(Math.abs(cell - from), 9), ease: 'inOutQuad', onUpdate: () => set(cur.current.y) })
    return () => { a.pause() }
  }, [cell])
  return (
    <span aria-hidden className="inline-block w-[0.62em] overflow-hidden text-center align-middle" style={{ height: `${ROLL_LH}em`, lineHeight: `${ROLL_LH}em` }}>
      <span ref={ref} className="block will-change-transform" style={{ transform: `translateY(${-cur.current.y * ROLL_LH}em)` }}>
        {ROLL_CELLS.map((c, i) => <span key={i} className="block" style={{ height: `${ROLL_LH}em` }}>{c}</span>)}
      </span>
    </span>
  )
}

/** Mechanical-counter number: each digit is a vertical strip that rolls up/down; 0 shows as blank. */
export function Roll({ value }: { value: number }) {
  const n = Math.max(0, Math.round(value))
  const str = String(n)
  const cols = useRef(1)
  cols.current = Math.max(cols.current, str.length) // keep emptied columns so they roll to blank instead of vanishing
  return (
    <span role="text" aria-label={str} className="inline-flex tabular-nums">
      {Array.from({ length: cols.current }, (_, i) => {
        const pos = cols.current - 1 - i // 0 = units column
        const d = pos < str.length ? str[str.length - 1 - pos] : ''
        const cell = n === 0 ? 0 : d === '' ? 0 : d === '0' ? 10 : Number(d)
        return <RollDigit key={pos} cell={cell} />
      })}
    </span>
  )
}

/** Width (0-100%) that glides to `pct`. Replaces CSS `transition: width` so easing matches the rest. */
export function useGlide<T extends HTMLElement>(pct: number) {
  const ref = useRef<T>(null)
  const first = useRef(true)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    if (first.current || reduced()) { el.style.width = `${pct}%`; if (first.current) { first.current = false; if (!reduced()) animate(el, { width: ['0%', `${pct}%`], duration: DUR, ease: EASE }) } return }
    const a = animate(el, { width: `${pct}%`, duration: DUR, ease: EASE })
    return () => { a.pause() }
  }, [pct])
  return ref
}

/**
 * FLIP reorder: children carrying `data-flip="<key>"` slide from their old position to their new one,
 * and brand-new children pop in. Re-runs whenever `deps` change.
 */
export function useFlip<T extends HTMLElement>(deps: unknown[]) {
  const ref = useRef<T>(null)
  const prev = useRef(new Map<string, DOMRect>())
  useLayoutEffect(() => {
    const root = ref.current
    if (!root) return
    const next = new Map<string, DOMRect>()
    const fresh: HTMLElement[] = []
    root.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
      const key = el.dataset.flip!
      const box = el.getBoundingClientRect()
      next.set(key, box)
      const old = prev.current.get(key)
      if (!old) { fresh.push(el); return }
      const dx = old.left - box.left, dy = old.top - box.top
      if (!reduced() && (dx || dy)) animate(el, { translateX: [dx, 0], translateY: [dy, 0], duration: DUR, ease: EASE })
    })
    if (prev.current.size && fresh.length && !reduced()) {
      animate(fresh, { opacity: [0, 1], scale: [0.6, 1], duration: DUR, ease: 'outBack', delay: stagger(40) })
    }
    prev.current = next
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return ref
}

/** Stagger children marked `data-in` into view once on mount. */
export function useEnter<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useLayoutEffect(() => {
    const els = ref.current?.querySelectorAll('[data-in]')
    if (!els?.length || reduced()) return
    animate(els, { opacity: [0, 1], translateY: [24, 0], duration: DUR, ease: EASE, delay: stagger(90) })
  }, [])
  return ref
}

/**
 * Mode transition: when `id` changes the old content animates out, then the new content swaps in and
 * its `[data-in]` pieces stagger up. Children render from the latest props except while leaving.
 */
export function ModeTransition({ id, children }: { id: string; children: ReactNode }) {
  // `held` is the mode currently on screen; it lags `id` while the exit animation plays.
  const [heldId, setHeldId] = useState(id)
  const box = useRef<HTMLDivElement>(null)
  const live = heldId === id
  const lastLive = useRef(children) // last render of the held mode, replayed while it exits
  if (live) lastLive.current = children

  // Exit, then swap to the newest content.
  useLayoutEffect(() => {
    if (heldId === id) return
    const el = box.current
    if (!el || reduced()) { setHeldId(id); return }
    const a = animate(el, { opacity: 0, translateY: -30, scale: 0.97, duration: 300, ease: 'inQuad', onComplete: () => setHeldId(id) })
    return () => { a.pause() }
  }, [id, heldId])

  // Enter after a swap (not on first mount).
  const entered = useRef(heldId)
  useLayoutEffect(() => {
    if (entered.current === heldId) return
    entered.current = heldId
    const el = box.current
    if (!el) return
    utils.set(el, { opacity: 1, translateY: 0, scale: 1 })
    if (reduced()) return
    const parts = el.querySelectorAll('[data-in]')
    animate(el, { opacity: [0, 1], duration: 250, ease: 'outQuad' })
    if (parts.length) animate(parts, { opacity: [0, 1], translateY: [40, 0], duration: 800, ease: EASE, delay: stagger(110) })
  }, [heldId])

  return <div ref={box} className="w-full">{live ? children : lastLive.current}</div>
}

/**
 * Tiles marked `data-col="<key>"` that disappear from one column and appear in another (someone changed
 * their mind) fly from the old tile's position to the new one; other newcomers pop in. Re-runs on `deps`.
 */
export function useFlyBetween<T extends HTMLElement>(deps: unknown[]) {
  const ref = useRef<T>(null)
  const prev = useRef<Map<string, DOMRect[]> | null>(null)
  useLayoutEffect(() => {
    const root = ref.current
    if (!root) return
    const next = new Map<string, DOMRect[]>()
    const els = new Map<string, HTMLElement[]>()
    root.querySelectorAll<HTMLElement>('[data-col]').forEach((el) => {
      const k = el.dataset.col!
      if (!next.has(k)) { next.set(k, []); els.set(k, []) }
      next.get(k)!.push(el.getBoundingClientRect())
      els.get(k)!.push(el)
    })
    const before = prev.current
    prev.current = next
    if (!before || reduced()) return
    const sources: DOMRect[] = []
    for (const [k, rects] of before) {
      const now = next.get(k)?.length ?? 0
      if (rects.length > now) sources.push(...rects.slice(now))
    }
    for (const [k, list] of els) {
      for (let i = before.get(k)?.length ?? 0; i < list.length; i++) {
        const el = list[i], src = sources.shift()
        if (src) {
          const box = next.get(k)![i]
          animate(el, { translateX: [src.left - box.left, 0], translateY: [src.top - box.top, 0], duration: DUR, ease: 'inOutCubic', zIndex: 10 })
        } else animate(el, { opacity: [0, 1], scale: [0.6, 1], duration: DUR, ease: 'outBack' })
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return ref
}
