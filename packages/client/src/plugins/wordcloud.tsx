import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { animate } from 'animejs'
import type { WordCloudAction, WordCloudConfig, WordCloudView } from '@feedback/shared'
import { COLORS } from '../components/charts.tsx'
import { reduced, useFlip } from '../components/anim.tsx'
import { Button, inputCls } from '../components/ui.tsx'
import type { ConfigProps, DisplayProps, PluginUI, VoterProps } from './types.ts'
import { WordcloudIcon } from './icons.tsx'

function ConfigForm({ config, onChange }: ConfigProps<WordCloudConfig>) {
  return <input className={inputCls} placeholder="Prompt (e.g. How do you feel about today?)" value={config.prompt} onChange={(e) => onChange({ prompt: e.target.value })} />
}

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)

function Cloud({ words, big }: { words: WordCloudView['words']; big: boolean }) {
  const max = Math.max(1, ...words.map((w) => w.count))
  const [min, span] = big ? [3, 9] : [1, 2.5] // rem
  const ref = useFlip<HTMLDivElement>([words])
  return (
    <div ref={ref} className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 leading-none">
      {[...words].sort((a, b) => hash(a.word) - hash(b.word)).slice(0, 80).map(({ word, count }) => (
        <span key={word} data-flip={word} className="font-bold transition-[font-size] duration-700 ease-out" style={{ fontSize: `${min + span * (count / max)}rem`, color: COLORS[hash(word) % COLORS.length] }}>
          {word}
        </span>
      ))}
    </div>
  )
}

/** Manager <-> big screen "show bars" flag (same-origin BroadcastChannel, keyed by room code from the URL). */
function useBarsMode(): [boolean, (v: boolean) => void] {
  const [on, setOn] = useState(false)
  const ch = useRef<BroadcastChannel | null>(null)
  useEffect(() => {
    const code = location.pathname.split('/')[2] ?? ''
    const c = new BroadcastChannel(`wordcloud-bars:${code}`)
    c.onmessage = (e) => setOn(!!e.data)
    ch.current = c
    return () => { c.close(); ch.current = null }
  }, [])
  return [on, (v) => { setOn(v); ch.current?.postMessage(v) }]
}

function Top10({ words, big = false }: { words: WordCloudView['words']; big?: boolean }) {
  const top = [...words].sort((a, b) => b.count - a.count || a.word.localeCompare(b.word)).slice(0, 10)
  const max = Math.max(1, ...top.map((w) => w.count))
  return (
    <ol className={`flex flex-col ${big ? 'gap-4' : 'gap-2'}`}>
      {top.map(({ word, count }, i) => (
        <li key={word} className={`flex items-center ${big ? 'gap-6 text-4xl' : 'gap-3 text-sm'}`}>
          <span className={`${big ? 'w-12' : 'w-5'} text-right tabular-nums opacity-50`}>{i + 1}</span>
          <span className={`${big ? 'w-72' : 'w-28'} truncate font-semibold`} title={word}>{word}</span>
          <div className={`${big ? 'h-10' : 'h-5'} flex-1 overflow-hidden rounded-full bg-slate-500/20`}>
            <div className="h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${(count / max) * 100}%`, background: COLORS[hash(word) % COLORS.length] }} />
          </div>
          <span className={`${big ? 'w-20' : 'w-8'} text-right tabular-nums opacity-70`}>{count}</span>
        </li>
      ))}
    </ol>
  )
}

/** Swaps content by sliding the old out to the left, then the new in from the right. */
function SlideSwap({ id, children }: { id: string; children: ReactNode }) {
  const [heldId, setHeldId] = useState(id)
  const box = useRef<HTMLDivElement>(null)
  const last = useRef(children)
  const live = heldId === id
  if (live) last.current = children
  useLayoutEffect(() => {
    if (heldId === id) return
    const el = box.current
    if (!el || reduced()) { setHeldId(id); return }
    const a = animate(el, { translateX: '-110%', opacity: 0, duration: 350, ease: 'inQuad', onComplete: () => setHeldId(id) })
    return () => { a.pause() }
  }, [id, heldId])
  const entered = useRef(heldId)
  useLayoutEffect(() => {
    if (entered.current === heldId) return
    entered.current = heldId
    const el = box.current
    if (!el) return
    if (reduced()) { el.style.transform = ''; el.style.opacity = ''; return }
    animate(el, { translateX: ['110%', '0%'], opacity: [0, 1], duration: 500, ease: 'outQuad' })
  }, [heldId])
  // overflow-x-clip: the off-screen slide must not widen the parent (Screen's Fit measures scrollWidth and would shrink everything).
  return <div className="w-full overflow-x-clip"><div ref={box} className="w-full">{live ? children : last.current}</div></div>
}

function Display({ config, view, big, host }: DisplayProps<WordCloudConfig, WordCloudView>) {
  const [bars, setBars] = useBarsMode()
  const has = view.words.length > 0
  return (
    <div className="flex w-full flex-col gap-8">
      <div className="flex items-start justify-between gap-4">
        <h2 data-in className={`font-bold ${big ? 'text-6xl' : 'text-xl'}`}>{config.prompt}</h2>
        {!big && host && (
          <button type="button" onClick={() => setBars(!bars)} className="shrink-0 rounded-lg border border-slate-400/40 px-3 py-1 text-sm font-medium hover:bg-slate-500/10">
            Big screen: {bars ? 'bars' : 'cloud'} · switch
          </button>
        )}
      </div>
      {!has ? <p className={`opacity-60 ${big ? 'text-4xl' : ''}`}>Waiting for words…</p>
        : big ? <SlideSwap id={bars ? 'bars' : 'cloud'}>{bars ? <Top10 words={view.words} big /> : <Cloud words={view.words} big />}</SlideSwap>
        : <><Cloud words={view.words} big={false} /><Top10 words={view.words} /></>}
    </div>
  )
}

function Voter({ config, view, send }: VoterProps<WordCloudConfig, WordCloudView, WordCloudAction>) {
  const [text, setText] = useState('')
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-2xl font-bold">{config.prompt}</h2>
      <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) send({ type: 'submit', text }); setText('') }}>
        <input className={inputCls} maxLength={200} placeholder="Type a word or sentence…" value={text} onChange={(e) => setText(e.target.value)} />
        <Button disabled={!text.trim()}>Send</Button>
      </form>
      {view.mine > 0 && <p className="text-center text-slate-500">Sent {view.mine} ✓</p>}
    </div>
  )
}

export const wordcloudUI: PluginUI = { type: 'wordcloud', icon: WordcloudIcon, name: 'Word cloud', blurb: 'Sentences are split into words and shown as a live cloud', defaultConfig: { prompt: '' }, ConfigForm, Display, Voter }
