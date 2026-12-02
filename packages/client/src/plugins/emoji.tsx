import { useEffect, useRef, useState } from 'react'
import { animate } from 'animejs'
import type { EmojiAction, EmojiConfig, EmojiView } from '@feedback/shared'
import { reduced, useFlip } from '../components/anim.tsx'
import { inputCls } from '../components/ui.tsx'
import type { ConfigProps, DisplayProps, PluginUI, VoterProps } from './types.ts'
import { EmojiIcon } from './icons.tsx'

const QUICK = ['👍', '❤️', '😂', '🎉', '😮', '🤔', '👏', '🔥', '😢', '🙌', '💡', '😴']
const MORE = ['😀', '😍', '🥳', '😎', '🤯', '😡', '🙏', '💪', '👎', '👀', '🚀', '⭐', '✅', '❌', '💯', '☕', '🍕', '🌈', '🐱', '🐶', '🤝', '🎶', '😬', '🥲']

function ConfigForm({ config, onChange }: ConfigProps<EmojiConfig>) {
  return <input className={inputCls} placeholder="Prompt (e.g. How was the lecture?)" value={config.prompt} onChange={(e) => onChange({ prompt: e.target.value })} />
}

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)

/** Each emoji flies in from a screen edge the first time it appears and pulses when its count grows. */
function Item({ emoji, count, size, seen }: { emoji: string; count: number; size: number; seen: Set<string> }) {
  const ref = useRef<HTMLSpanElement>(null)
  const prev = useRef(count)
  const prevSize = useRef(size)
  useEffect(() => {
    const el = ref.current
    const ratio = prevSize.current / size
    if (!el || reduced()) { seen.add(emoji); prevSize.current = size; return }
    if (!seen.has(emoji) && seen.size > 0) {
      const a = hash(emoji) % 4
      const far = Math.max(innerWidth, innerHeight)
      const [x, y] = [[-far, 0], [far, 0], [0, -far], [0, far]][a]
      animate(el, { translateX: [x, 0], translateY: [y, 0], rotate: [a % 2 ? 180 : -180, 0], opacity: [0, 1], duration: 1100, ease: 'outBack' })
    } else if (count > prev.current || Math.abs(ratio - 1) > 0.005) {
      // Layout jumps to the new size at once (so the FLIP in `Cloud` measures true positions);
      // the glyph eases from its old visual size via transform, with only a gentle swell on a new vote.
      const swell = count > prev.current ? 1.08 : 1
      animate(el, { scale: [ratio * swell, 1], duration: 200, ease: 'outCubic' })
    }
    seen.add(emoji)
    prev.current = count
    prevSize.current = size
  }, [emoji, count, size, seen])
  return <span ref={ref} className="inline-block leading-none" style={{ fontSize: `${size}rem` }}>{emoji}</span>
}

function Cloud({ emojis, big }: { emojis: EmojiView['emojis']; big: boolean }) {
  const max = Math.max(1, ...emojis.map((e) => e.count))
  const [min, span] = big ? [4, 12] : [1.5, 3]
  const ref = useFlip<HTMLDivElement>([emojis])
  const seen = useRef(new Set<string>())
  return (
    <div ref={ref} className={`flex flex-wrap items-center justify-center ${big ? 'gap-6' : 'gap-3'}`}>
      {[...emojis].sort((a, b) => hash(a.emoji) - hash(b.emoji)).map(({ emoji, count }) => (
        <span key={emoji} data-flip={emoji} className="inline-flex flex-col items-center">
          <Item emoji={emoji} count={count} size={min + span * Math.sqrt(count / max)} seen={seen.current} />
        </span>
      ))}
    </div>
  )
}

function Display({ config, view, big }: DisplayProps<EmojiConfig, EmojiView>) {
  return (
    <div className="flex w-full flex-col gap-8">
      <h2 data-in className={`font-bold ${big ? 'text-6xl' : 'text-xl'}`}>{config.prompt}</h2>
      {view.emojis.length ? <Cloud emojis={view.emojis} big={big} /> : <p className={`opacity-60 ${big ? 'text-4xl' : ''}`}>Waiting for emoji…</p>}
    </div>
  )
}

function Voter({ config, view, send }: VoterProps<EmojiConfig, EmojiView, EmojiAction>) {
  const [more, setMore] = useState(false)
  const [custom, setCustom] = useState('')
  const left = view.max - view.mine
  const tap = (emoji: string) => { if (left > 0) send({ type: 'send', emoji }) }
  const btn = 'rounded-xl bg-slate-100 py-2 text-3xl active:scale-90 transition-transform disabled:opacity-40 dark:bg-slate-800'
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-2xl font-bold">{config.prompt}</h2>
      <div className="grid grid-cols-4 gap-2">
        {(more ? [...QUICK, ...MORE] : QUICK).map((e) => <button key={e} type="button" className={btn} disabled={left <= 0} onClick={() => tap(e)}>{e}</button>)}
      </div>
      <button type="button" className="text-sm text-slate-500 underline" onClick={() => setMore(!more)}>{more ? 'Fewer' : 'More emoji'}</button>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (custom.trim()) tap(custom.trim()); setCustom('') }}>
        <input className={inputCls} placeholder="Or type/paste one emoji…" value={custom} onChange={(e) => setCustom(e.target.value)} />
        <button className="rounded-xl bg-slate-900 px-4 text-white disabled:opacity-40 dark:bg-white dark:text-slate-900" disabled={!custom.trim() || left <= 0}>Send</button>
      </form>
      <p className="text-center text-slate-500">{left > 0 ? `${left} left` : 'No more emoji to send'}</p>
      {view.emojis.length > 0 && <Cloud emojis={view.emojis} big={false} />}
    </div>
  )
}

export const emojiUI: PluginUI = { type: 'emoji', icon: EmojiIcon, name: 'Emoji cloud', blurb: 'Everyone sends emoji; the most-sent grow biggest', defaultConfig: { prompt: '' }, ConfigForm, Display, Voter }
