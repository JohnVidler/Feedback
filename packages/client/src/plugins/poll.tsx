import type { PollAction, PollConfig, PollView } from '@feedback/shared'
import { BarChart, PieChart } from '../components/charts.tsx'
import { Num } from '../components/anim.tsx'
import { inputCls } from '../components/ui.tsx'
import type { ConfigProps, DisplayProps, PluginUI, VoterProps } from './types.ts'

const defaultConfig: PollConfig = { question: '', options: ['Yes', 'No', 'Not sure'], chart: 'bar' }

function ConfigForm({ config, onChange }: ConfigProps<PollConfig>) {
  return (
    <div className="space-y-3">
      <input className={inputCls} placeholder="Question" value={config.question} onChange={(e) => onChange({ ...config, question: e.target.value })} />
      <textarea className={inputCls} rows={4} placeholder="One option per line" value={config.options.join('\n')} onChange={(e) => onChange({ ...config, options: e.target.value.split('\n') })} />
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
      <p data-in className={`opacity-60 ${big ? 'text-3xl' : 'text-sm'}`}><Num value={view.total} /> vote{view.total === 1 ? '' : 's'}</p>
    </div>
  )
}

function Voter({ config, view, send }: VoterProps<PollConfig, PollView, PollAction>) {
  const voted = view.mine !== null
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-2xl font-bold">{config.question}</h2>
      {config.options.map((o, i) => (
        <button
          key={i}
          onClick={() => send({ type: 'vote', option: i })}
          className={`rounded-2xl border-2 px-5 py-5 text-left text-xl font-semibold transition active:scale-[.98] ${
            view.mine === i ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-900'
          }`}
        >
          {o}
        </button>
      ))}
      {voted && <p className="text-center text-slate-500">Vote recorded ✓ — tap another option to change it</p>}
    </div>
  )
}

export const pollUI: PluginUI = { type: 'poll', name: 'Poll', blurb: 'One vote each (changeable), shown as a bar or pie chart', defaultConfig, ConfigForm, Display, Voter }
