import { useState } from 'react'
import type { WordCloudAction, WordCloudConfig, WordCloudView } from '@feedback/shared'
import { COLORS } from '../components/charts.tsx'
import { useFlip } from '../components/anim.tsx'
import { Button, inputCls } from '../components/ui.tsx'
import type { ConfigProps, DisplayProps, PluginUI, VoterProps } from './types.ts'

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

function Display({ config, view, big }: DisplayProps<WordCloudConfig, WordCloudView>) {
  return (
    <div className="flex w-full flex-col gap-8">
      <h2 data-in className={`font-bold ${big ? 'text-6xl' : 'text-xl'}`}>{config.prompt}</h2>
      {view.words.length ? <Cloud words={view.words} big={big} /> : <p className={`opacity-60 ${big ? 'text-4xl' : ''}`}>Waiting for words…</p>}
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
      {view.words.length > 0 && <Cloud words={view.words} big={false} />}
    </div>
  )
}

export const wordcloudUI: PluginUI = { type: 'wordcloud', name: 'Word cloud', blurb: 'Sentences are split into words and shown as a live cloud', defaultConfig: { prompt: '' }, ConfigForm, Display, Voter }
