import type { PollAction, PollConfig, PollView } from '@feedback/shared'
import { BarChart, PieChart } from '../components/charts.tsx'
import { Num } from '../components/anim.tsx'
import { inputCls } from '../components/ui.tsx'
import type { ConfigProps, DisplayProps, PluginUI, VoterProps } from './types.ts'
import { PollIcon } from './icons.tsx'

const defaultConfig: PollConfig = { question: '', options: ['Yes', 'No', 'Not sure'], chart: 'bar', maxVotes: 1 }

const stepCls = 'h-11 w-11 rounded-xl border border-slate-300 text-2xl font-semibold leading-none transition hover:border-indigo-400 active:scale-95 disabled:opacity-40 disabled:hover:border-slate-300 dark:border-slate-700'

function ConfigForm({ config, onChange }: ConfigProps<PollConfig>) {
  const setVotes = (n: number) => onChange({ ...config, maxVotes: Math.min(99, Math.max(1, Math.floor(n) || 1)) })
  return (
    <div className="space-y-3">
      <input className={inputCls} placeholder="Question" value={config.question} onChange={(e) => onChange({ ...config, question: e.target.value })} />
      <textarea className={inputCls} rows={4} placeholder="One option per line" value={config.options.join('\n')} onChange={(e) => onChange({ ...config, options: e.target.value.split('\n') })} />
      <div className="flex items-center justify-between gap-3 font-medium">
        Votes per person
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Fewer votes" disabled={config.maxVotes <= 1} onClick={() => setVotes(config.maxVotes - 1)} className={stepCls}>−</button>
          <input type="number" min={1} max={99} className={`${inputCls} !w-16 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`} value={config.maxVotes} onChange={(e) => setVotes(Number(e.target.value))} />
          <button type="button" aria-label="More votes" disabled={config.maxVotes >= 99} onClick={() => setVotes(config.maxVotes + 1)} className={stepCls}>+</button>
        </div>
      </div>
      <div className="flex gap-2">
        {(['bar', 'pie'] as const).map((c) => (
          <button key={c} onClick={() => onChange({ ...config, chart: c })} className={`flex-1 rounded-xl border px-3 py-2 font-medium ${config.chart === c ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 dark:border-slate-700'}`}>
            {c === 'bar' ? 'Bar chart' : 'Pie chart'}
          </button>
        ))}
      </div>
    </div>
  )
}

function Display({ config, view, big }: DisplayProps<PollConfig, PollView>) {
  const Chart = config.chart === 'pie' ? PieChart : BarChart
  return (
    <div className="flex w-full flex-col gap-6">
      <h2 data-in className={`font-bold ${big ? 'text-6xl' : 'text-xl'}`}>{config.question}</h2>
      <Chart labels={config.options} counts={view.counts} big={big} />
      <p data-in className={`mt-4 text-center opacity-40 ${big ? 'text-3xl' : 'text-sm'}`}><Num value={view.total} /> vote{view.total === 1 ? '' : 's'}</p>
    </div>
  )
}

function Voter({ config, view, send }: VoterProps<PollConfig, PollView, PollAction>) {
  const n = Math.max(1, config.maxVotes ?? 1)
  const left = n - view.mine.length
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-2xl font-bold">{config.question}</h2>
      {config.options.map((o, i) => (
        <button
          key={i}
          onClick={() => send({ type: 'vote', option: i })}
          className={`rounded-2xl border-2 px-5 py-5 text-left text-xl font-semibold transition active:scale-[.98] ${
            view.mine.includes(i) ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-900'
          }`}
        >
          {o}
        </button>
      ))}
      {n === 1
        ? view.mine.length > 0 && <p className="text-center text-slate-500">Vote recorded ✓ — tap another option to change it</p>
        : <p className="text-center text-slate-500">{left} of {n} votes left — tap a chosen option to withdraw it</p>}
    </div>
  )
}

export const pollUI: PluginUI = { type: 'poll', icon: PollIcon, name: 'Poll', blurb: 'One vote each by default (or up to n; changeable), shown as a bar or pie chart', defaultConfig, ConfigForm, Display, Voter }
