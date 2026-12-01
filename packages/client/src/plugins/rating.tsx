import { RATING_RANGE, type RatingAction, type RatingConfig, type RatingScale, type RatingView } from '@feedback/shared'
import { Num, useTween } from '../components/anim.tsx'
import { inputCls } from '../components/ui.tsx'
import type { ConfigProps, DisplayProps, PluginUI, VoterProps } from './types.ts'
import { RatingIcon } from './icons.tsx'

const defaultConfig: RatingConfig = { question: '', scale: 'stars' }
const SCALE_NAMES: Record<RatingScale, string> = { '0-10': '0–10', stars: '1–5 stars', faces: '1–3 faces', likert: '1–7 Likert', nps: 'NPS (0–10)' }
const FACES = ['😞', '😐', '😊']
const values = (s: RatingScale) => { const [lo, hi] = RATING_RANGE[s]; return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i) }
const label = (s: RatingScale, v: number) => (s === 'faces' ? FACES[v - 1] : s === 'stars' ? '★' : String(v))
const group = (s: RatingScale, v: number) => (s !== 'nps' ? 'bg-indigo-500' : v >= 9 ? 'bg-emerald-500' : v >= 7 ? 'bg-amber-400' : 'bg-rose-500')

function ConfigForm({ config, onChange }: ConfigProps<RatingConfig>) {
  return (
    <div className="space-y-3">
      <input className={inputCls} placeholder="Question" value={config.question} onChange={(e) => onChange({ ...config, question: e.target.value })} />
      <div className="flex flex-wrap gap-2">
        {(Object.keys(SCALE_NAMES) as RatingScale[]).map((s) => (
          <button key={s} onClick={() => onChange({ ...config, scale: s })} className={`flex-1 rounded-xl border px-3 py-2 font-medium ${config.scale === s ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 dark:border-slate-700'}`}>
            {SCALE_NAMES[s]}
          </button>
        ))}
      </div>
    </div>
  )
}

function Display({ config, view, big }: DisplayProps<RatingConfig, RatingView>) {
  const s = config.scale
  const [lo] = RATING_RANGE[s]
  const max = Math.max(1, ...view.counts)
  const avg = view.average
  const shown = useTween(avg ?? 0)
  return (
    <div className="flex w-full flex-col gap-6">
      <h2 data-in className={`font-bold ${big ? 'text-6xl' : 'text-xl'}`}>{config.question}</h2>
      <div data-in className="flex items-baseline gap-4">
        <span className={`font-extrabold tabular-nums ${big ? 'text-9xl' : 'text-5xl'}`}>{avg === null ? '–' : shown.toFixed(1)}</span>
        {s === 'nps' && view.nps !== null && <span className={`opacity-80 ${big ? 'text-5xl' : 'text-xl'}`}>NPS <Num value={view.nps} /></span>}
        <span className={`opacity-60 ${big ? 'text-3xl' : 'text-sm'}`}>average · <Num value={view.total} /> rating{view.total === 1 ? '' : 's'}</span>
      </div>
      <div className={`flex items-end gap-2 ${big ? 'h-96' : 'h-40'}`}>
        {view.counts.map((c, i) => (
          <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className={`tabular-nums opacity-70 ${big ? 'text-3xl' : 'text-xs'}`}>{c}</span>
            <div className={`w-full rounded-t-lg ${group(s, lo + i)}`} style={{ height: `${(c / max) * 100}%`, minHeight: c ? 4 : 0, transition: 'height .5s' }} />
            <span className={big ? 'text-4xl' : 'text-sm'}>{s === 'stars' ? `${lo + i}★` : label(s, lo + i)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function Voter({ config, view, send }: VoterProps<RatingConfig, RatingView, RatingAction>) {
  const s = config.scale
  const vals = values(s)
  const cols = s === 'faces' ? 3 : s === 'stars' ? 5 : vals.length > 7 ? 4 : vals.length
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-2xl font-bold">{config.question}</h2>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {vals.map((v) => {
          const on = s === 'stars' ? view.mine !== null && v <= view.mine : view.mine === v
          return (
            <button key={v} aria-label={`Rate ${v}`} aria-pressed={view.mine === v} onClick={() => send({ type: 'rate', value: v })}
              className={`rounded-2xl border-2 py-4 font-bold transition active:scale-95 ${s === 'faces' ? 'text-5xl' : s === 'stars' ? 'text-4xl' : 'text-2xl'} ${on ? (s === 'stars' ? 'border-amber-400 bg-amber-400 text-white' : 'border-indigo-600 bg-indigo-600 text-white') : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900'}`}>
              {label(s, v)}
            </button>
          )
        })}
      </div>
      {s === 'nps' && <p className="flex justify-between text-sm text-slate-500"><span>Not likely</span><span>Very likely</span></p>}
      {view.mine !== null && <p className="text-center text-slate-500">Rating recorded ✓ — tap another to change it</p>}
    </div>
  )
}

export const ratingUI: PluginUI = { type: 'rating', icon: RatingIcon, name: 'Rating', blurb: 'Quick scale: 0–10, stars, faces, Likert or NPS', defaultConfig, ConfigForm, Display, Voter }
