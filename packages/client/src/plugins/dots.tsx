import type { DotsAction, DotsConfig, DotsView } from '@feedback/shared'
import { BarChart } from '../components/charts.tsx'
import { Num } from '../components/anim.tsx'
import { inputCls } from '../components/ui.tsx'
import type { ConfigProps, DisplayProps, PluginUI, VoterProps } from './types.ts'
import { DotsIcon } from './icons.tsx'

const defaultConfig: DotsConfig = { question: '', options: ['Option A', 'Option B', 'Option C'], dots: 5 }

const stepCls = 'h-11 w-11 rounded-xl border border-slate-300 text-2xl font-semibold leading-none transition hover:border-indigo-400 active:scale-95 disabled:opacity-40 dark:border-slate-700'

function ConfigForm({ config, onChange }: ConfigProps<DotsConfig>) {
  const setDots = (n: number) => onChange({ ...config, dots: Math.min(20, Math.max(1, Math.floor(n) || 1)) })
  return (
    <div className="space-y-3">
      <input className={inputCls} placeholder="Question" value={config.question} onChange={(e) => onChange({ ...config, question: e.target.value })} />
      <textarea className={inputCls} rows={4} placeholder="One option per line" value={config.options.join('\n')} onChange={(e) => onChange({ ...config, options: e.target.value.split('\n') })} />
      <div className="flex items-center justify-between gap-3 font-medium">
        Dots per person
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Fewer dots" disabled={config.dots <= 1} onClick={() => setDots(config.dots - 1)} className={stepCls}>−</button>
          <span className="w-10 text-center tabular-nums">{config.dots}</span>
          <button type="button" aria-label="More dots" disabled={config.dots >= 20} onClick={() => setDots(config.dots + 1)} className={stepCls}>+</button>
        </div>
      </div>
    </div>
  )
}

function Display({ config, view, big }: DisplayProps<DotsConfig, DotsView>) {
  return (
    <div className="flex w-full flex-col gap-6">
      <h2 data-in className={`font-bold ${big ? 'text-6xl' : 'text-xl'}`}>{config.question}</h2>
      <BarChart labels={config.options} counts={view.counts} big={big} />
      <p data-in className={`mt-4 text-center opacity-40 ${big ? 'text-3xl' : 'text-sm'}`}><Num value={view.total} /> dot{view.total === 1 ? '' : 's'} placed</p>
    </div>
  )
}

function Voter({ config, view, send }: VoterProps<DotsConfig, DotsView, DotsAction>) {
  const used = view.mine.reduce((a, b) => a + b, 0)
  const left = config.dots - used
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-2xl font-bold">{config.question}</h2>
      <p className="text-slate-500">{left} of {config.dots} dots left</p>
      {config.options.map((o, i) => (
        <div key={i} className="flex items-center gap-3 rounded-2xl border-2 border-slate-300 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900">
          <div className="min-w-0 flex-1">
            <div className="text-lg font-semibold">{o}</div>
            <div className="mt-1 flex min-h-4 flex-wrap gap-1">
              {Array.from({ length: view.mine[i] ?? 0 }, (_, k) => <span key={k} className="h-3.5 w-3.5 rounded-full bg-indigo-600" />)}
            </div>
          </div>
          <button type="button" aria-label={`Remove a dot from ${o}`} disabled={!view.mine[i]} onClick={() => send({ type: 'remove', option: i })} className={stepCls}>−</button>
          <button type="button" aria-label={`Add a dot to ${o}`} disabled={left <= 0} onClick={() => send({ type: 'add', option: i })} className={stepCls}>+</button>
        </div>
      ))}
    </div>
  )
}

export const dotsUI: PluginUI = { type: 'dots', icon: DotsIcon, name: 'Dot voting', blurb: 'Each person spreads N dots across options; stacking allowed', defaultConfig, ConfigForm, Display, Voter }
