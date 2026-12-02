import { useEffect, useState } from 'react'

/**
 * DEV-ONLY "magic" bot. Drives the voter UI like a restless audience member:
 * at random intervals it clicks a random enabled button, types into a text/number
 * field (and submits), nudges a range input, or scribbles on a canvas. Purely
 * DOM-driven, so it works with every plugin without per-plugin code.
 * Mount only under `import.meta.env.DEV`.
 */
const WORDS = ['alpha', 'banana', 'quantum', 'lecture', 'coffee', 'slides', 'maybe', 'faster', 'clearer', 'examples', 'break', 'recursion', 'diagram', 'louder', 'pace']
const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)]
const phrase = () => Array.from({ length: 1 + Math.floor(Math.random() * 4) }, () => pick(WORDS)).join(' ')

/** Set a React-controlled input's value so its onChange fires. */
function setValue(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, value)
  el.dispatchEvent(new Event('input', { bubbles: true }))
}

const usable = (el: Element) => {
  if (el.closest('[data-magic-ignore]')) return false
  const h = el as HTMLElement
  if (!h.offsetParent && getComputedStyle(h).position !== 'fixed') return false
  return getComputedStyle(h).pointerEvents !== 'none'
}

function scribble(c: HTMLCanvasElement) {
  const r = c.getBoundingClientRect()
  const at = () => ({ clientX: r.left + Math.random() * r.width, clientY: r.top + Math.random() * r.height, bubbles: true, pointerId: 1, pointerType: 'touch', isPrimary: true })
  c.dispatchEvent(new PointerEvent('pointerdown', at()))
  for (let i = 0; i < 6; i++) c.dispatchEvent(new PointerEvent('pointermove', at()))
  c.dispatchEvent(new PointerEvent('pointerup', at()))
}

function act(): string | null {
  const root = document.querySelector('main')
  if (!root) return null
  const sel = 'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), canvas'
  const els = [...root.querySelectorAll<HTMLElement>(sel)].filter(usable)
  if (!els.length) return null
  const el = pick(els)
  if (el instanceof HTMLCanvasElement) { scribble(el); return 'draw' }
  if (el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && ['text', 'search', ''].includes(el.type))) {
    setValue(el, phrase().slice(0, el.maxLength > 0 ? el.maxLength : 80))
    el.form?.requestSubmit()
    return 'type'
  }
  if (el instanceof HTMLInputElement) {
    if (el.type === 'number') { setValue(el, String(Math.floor(Math.random() * 100))); el.form?.requestSubmit(); return 'number' }
    if (el.type === 'range') { const min = +el.min || 0, max = +el.max || 100; setValue(el, String(Math.round(min + Math.random() * (max - min)))); return 'range' }
    if (el.type === 'checkbox' || el.type === 'radio') { el.click(); return 'check' }
    return null
  }
  el.click()
  return 'click'
}

export function AutoVoter() {
  const [on, setOn] = useState(false)
  const [last, setLast] = useState('')
  useEffect(() => {
    if (!on) return
    let t: number
    const tick = () => {
      setLast(act() ?? 'idle')
      t = window.setTimeout(tick, 300 + Math.random() * 2200)
    }
    t = window.setTimeout(tick, 300)
    return () => window.clearTimeout(t)
  }, [on])
  return (
    <button
      type="button"
      data-magic-ignore
      onClick={() => setOn(!on)}
      aria-pressed={on}
      title="Dev only: auto-play this voter with random input"
      className={`fixed bottom-3 left-3 z-50 rounded-full px-3 py-2 text-sm font-semibold shadow-lg ${on ? 'animate-pulse bg-fuchsia-600 text-white' : 'bg-slate-800/80 text-slate-100'}`}
    >
      🪄 Magic {on ? `on · ${last}` : 'off'}
    </button>
  )
}
