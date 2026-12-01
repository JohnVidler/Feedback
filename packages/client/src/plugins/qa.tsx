import { useState } from 'react'
import type { QaAction, QaConfig, QaHostAction, QaView } from '@feedback/shared'
import { Num, useFlip } from '../components/anim.tsx'
import { Button, inputCls } from '../components/ui.tsx'
import type { ConfigProps, DisplayProps, PluginUI, VoterProps } from './types.ts'
import { QaIcon } from './icons.tsx'

const defaultConfig: QaConfig = { prompt: '' }

function ConfigForm({ config, onChange }: ConfigProps<QaConfig>) {
  return <input className={inputCls} placeholder="Prompt (e.g. Any questions?)" value={config.prompt} onChange={(e) => onChange({ ...config, prompt: e.target.value })} />
}

function Display({ config, view, big, host }: DisplayProps<QaConfig, QaView>) {
  const list = useFlip<HTMLDivElement>([view.questions])
  const open = view.questions.filter((q) => !q.answered)
  const shown = big ? view.questions.slice(0, 8) : view.questions
  return (
    <div ref={list} className="flex w-full flex-col gap-4">
      <h2 data-in className={`font-bold ${big ? 'text-5xl opacity-70' : 'text-xl'}`}>{config.prompt}</h2>
      {shown.length === 0 && <p className={`opacity-60 ${big ? 'text-4xl' : ''}`}>Waiting for questions…</p>}
      {shown.map((q) => {
        const top = big && q.id === open[0]?.id
        return (
          <div key={q.id} data-flip={q.id} className={`flex items-center justify-between gap-4 rounded-xl bg-slate-200 dark:bg-slate-800 ${q.answered ? 'opacity-40' : ''} ${big ? (top ? 'p-8 text-6xl font-bold ring-4 ring-indigo-500' : 'p-5 text-3xl') : 'p-3'}`}>
            <span className={q.answered ? 'line-through' : ''}>{q.text}</span>
            <span className="flex shrink-0 items-center gap-3">
              <b className="tabular-nums">▲ <Num value={q.votes} /></b>
              {host && (
                <>
                  <button className="rounded-lg bg-emerald-600 px-2 py-1 text-sm font-semibold text-white" onClick={() => (host as (a: QaHostAction) => void)({ type: 'answer', id: q.id })}>{q.answered ? 'Reopen' : 'Answered'}</button>
                  <button className="rounded-lg bg-red-600 px-2 py-1 text-sm font-semibold text-white" onClick={() => { if (confirm(`Hide “${q.text}”?`)) (host as (a: QaHostAction) => void)({ type: 'hide', id: q.id }) }}>Hide</button>
                </>
              )}
            </span>
          </div>
        )
      })}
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
