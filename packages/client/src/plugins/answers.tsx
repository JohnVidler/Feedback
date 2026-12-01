import { useState } from 'react'
import { ANSWERS_PER_USER, ANSWER_MAX, type AnswersAction, type AnswersConfig, type AnswersHostAction, type AnswersView } from '@feedback/shared'
import { Button, inputCls } from '../components/ui.tsx'
import type { ConfigProps, DisplayProps, PluginUI, VoterProps } from './types.ts'
import { AnswersIcon } from './icons.tsx'

const defaultConfig: AnswersConfig = { prompt: '' }

function ConfigForm({ config, onChange }: ConfigProps<AnswersConfig>) {
  return <input className={inputCls} placeholder="Question (e.g. What was the muddiest point?)" value={config.prompt} onChange={(e) => onChange({ prompt: e.target.value })} />
}

function Cards({ items, big, host }: { items: AnswersView['items']; big: boolean; host?: (a: AnswersHostAction) => void }) {
  const shown = big ? items.slice(0, 18) : items
  return (
    <ul className={`grid gap-3 ${big ? 'grid-cols-3 gap-5' : 'grid-cols-1 sm:grid-cols-2'}`}>
      {shown.map((a) => (
        <li key={a.id} data-in className={`relative rounded-2xl border p-4 ${big ? 'text-3xl' : 'text-base'} ${a.pinned ? 'border-amber-500 bg-amber-500/15' : 'border-slate-300 bg-slate-100 dark:border-slate-700 dark:bg-slate-800/60'}`}>
          {a.pinned && <span aria-label="pinned" className="mr-1">📌</span>}
          {a.text}
          {host && (
            <span className="mt-2 flex gap-2 text-sm">
              <button className="rounded-lg border border-slate-400 px-2 py-0.5" onClick={() => host({ type: 'pin', id: a.id })}>{a.pinned ? 'Unpin' : 'Pin'}</button>
              <button className="rounded-lg border border-rose-500 px-2 py-0.5 text-rose-500" onClick={() => { if (confirm(`Delete “${a.text}”?`)) host({ type: 'delete', id: a.id }) }}>Delete</button>
            </span>
          )}
        </li>
      ))}
    </ul>
  )
}

function Display({ config, view, big, host }: DisplayProps<AnswersConfig, AnswersView>) {
  return (
    <div className="flex w-full flex-col gap-6">
      <h2 data-in className={`font-bold ${big ? 'text-6xl' : 'text-xl'}`}>{config.prompt}</h2>
      {view.items.length ? <Cards items={view.items} big={big} host={host} /> : <p className={`opacity-60 ${big ? 'text-4xl' : ''}`}>Waiting for answers…</p>}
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
