import { MATRIX_MAX, MATRIX_MIN, type MatrixAction, type MatrixConfig, type MatrixView } from '@feedback/shared'
import { Num, Roll } from '../components/anim.tsx'
import { inputCls } from '../components/ui.tsx'
import type { ConfigProps, DisplayProps, PluginUI, VoterProps } from './types.ts'
import { MatrixIcon } from './icons.tsx'

const defaultConfig: MatrixConfig = { prompt: '', x: { low: 'Low effort', high: 'High effort' }, y: { low: 'Low impact', high: 'High impact' } }
const STOPS = Array.from({ length: MATRIX_MAX - MATRIX_MIN + 1 }, (_, i) => MATRIX_MIN + i)

function ConfigForm({ config, onChange }: ConfigProps<MatrixConfig>) {
  const ax = (k: 'x' | 'y', side: 'low' | 'high', v: string) => onChange({ ...config, [k]: { ...config[k], [side]: v } })
  return (
    <div className="space-y-3">
      <input className={inputCls} placeholder="Question (e.g. Rate each idea)" value={config.prompt} onChange={(e) => onChange({ ...config, prompt: e.target.value })} />
      {(['x', 'y'] as const).map((k) => (
        <div key={k} className="flex gap-2">
          <input className={inputCls} placeholder={`${k.toUpperCase()} axis – low end`} value={config[k].low} onChange={(e) => ax(k, 'low', e.target.value)} />
          <input className={inputCls} placeholder={`${k.toUpperCase()} axis – high end`} value={config[k].high} onChange={(e) => ax(k, 'high', e.target.value)} />
        </div>
      ))}
    </div>
  )
}

/** 5×5 grid, y = +2 at the top. `cell` renders each square. */
function Grid({ config, big, cell }: { config: MatrixConfig; big: boolean; cell: (x: number, y: number) => React.ReactNode }) {
  const lab = `font-semibold opacity-70 ${big ? 'text-3xl' : 'text-sm'}`
  return (
    <div className="grid w-full items-stretch gap-2" style={{ gridTemplateColumns: 'auto 1fr' }}>
      {/* high at the top, low at the bottom; text rotated per label (writing-mode on the container would flip the flex axis) */}
      <div className={`flex flex-col justify-between ${lab}`}>
        {[config.y.high, config.y.low].map((t, i) => (
          <span key={i} className="text-center" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>{t}</span>
        ))}
      </div>
      <div className="grid aspect-square w-full gap-1" style={{ gridTemplateColumns: `repeat(${STOPS.length}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${STOPS.length}, minmax(0, 1fr))` }}>
        {[...STOPS].reverse().flatMap((y) => STOPS.map((x) => cell(x, y)))}
      </div>
      <span />
      <div className={`flex justify-between ${lab}`}><span>{config.x.low}</span><span>{config.x.high}</span></div>
    </div>
  )
}

const centre = (x: number, y: number) => (x === 0 && y === 0 ? 'ring-2 ring-current/40' : '')

function Display({ config, view, big }: DisplayProps<MatrixConfig, MatrixView>) {
  const max = Math.max(1, ...view.cells.flat())
  return (
    <div className="flex w-full flex-col gap-4">
      <h2 data-in className={`font-bold ${big ? 'text-6xl' : 'text-xl'}`}>{config.prompt}</h2>
      <div data-in className={big ? 'mx-auto w-[min(60vh,100%)]' : 'mx-auto w-full max-w-sm'}>
        <Grid config={config} big={big} cell={(x, y) => {
          const n = view.cells[y - MATRIX_MIN][x - MATRIX_MIN]
          return (
            <div key={`${x},${y}`} className={`flex min-h-0 min-w-0 items-center justify-center overflow-hidden rounded-lg bg-slate-500/10 font-bold ${big ? 'text-5xl' : 'text-lg'} ${centre(x, y)}`}
              style={n ? { backgroundColor: `rgb(99 102 241 / ${0.25 + 0.75 * (n / max)})`, color: n / max > 0.5 ? '#fff' : undefined } : undefined}>
              <Roll value={n} />
            </div>
          )
        }} />
      </div>
      <p data-in className={`mt-4 text-center opacity-40 ${big ? 'text-3xl' : 'text-sm'}`}><Num value={view.total} /> vote{view.total === 1 ? '' : 's'}</p>
    </div>
  )
}

function Voter({ config, view, send }: VoterProps<MatrixConfig, MatrixView, MatrixAction>) {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-2xl font-bold">{config.prompt}</h2>
      <Grid config={config} big={false} cell={(x, y) => {
        const mine = view.mine?.[0] === x && view.mine?.[1] === y
        return (
          <button key={`${x},${y}`} aria-label={`${config.x.low} to ${config.x.high}: ${x}, ${config.y.low} to ${config.y.high}: ${y}`} aria-pressed={mine}
            onClick={() => send({ type: 'set', x, y })}
            className={`flex min-h-0 min-w-0 items-center justify-center overflow-hidden rounded-lg border text-2xl transition active:scale-95 ${mine ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-slate-100 dark:border-slate-700 dark:bg-slate-800'} ${centre(x, y)}`}>
            {mine ? '✓' : ''}
          </button>
        )
      }} />
      <p className="text-center text-slate-500">{view.mine ? 'Vote recorded ✓ — tap another square to change it' : 'Tap a square to vote'}</p>
    </div>
  )
}

export const matrixUI: PluginUI = { type: 'matrix', icon: MatrixIcon, name: '2-axis grid', blurb: 'Place a vote on a 5×5 grid (e.g. effort vs impact); shown as a heatmap', defaultConfig, ConfigForm, Display, Voter }
