import { MOOD_PRESETS } from '@feedback/shared'
import type { MoodAction, MoodConfig, MoodValue, MoodView } from '@feedback/shared'
import { Num, useFlyBetween } from '../components/anim.tsx'
import { inputCls } from '../components/ui.tsx'
import type { ConfigProps, DisplayProps, PluginUI, VoterProps } from './types.ts'
import { MoodIcon } from './icons.tsx'

const defaultConfig: MoodConfig = { question: 'How are you feeling?', mode: 'traffic' }

// Shape + colour (not colour alone) for each mood.
const META: Record<MoodValue, { traffic: string; thumbs: string; label: string; bg: string; ring: string }> = {
  0: { traffic: '🔴', thumbs: '👎', label: 'Not good', bg: 'bg-rose-500', ring: 'border-rose-500' },
  1: { traffic: '🟡', thumbs: '', label: 'Okay', bg: 'bg-amber-400', ring: 'border-amber-400' },
  2: { traffic: '🟢', thumbs: '👍', label: 'Good', bg: 'bg-emerald-500', ring: 'border-emerald-500' },
}
const valuesFor = (m: MoodConfig['mode']): MoodValue[] => (m === 'thumbs' ? [0, 2] : [0, 1, 2])
const icon = (c: MoodConfig, v: MoodValue) => (c.preset ? MOOD_PRESETS[c.preset].icons[v] : c.mode === 'thumbs' ? META[v].thumbs : META[v].traffic)
const label = (c: MoodConfig, v: MoodValue) => (c.preset ? MOOD_PRESETS[c.preset].labels[v] : META[v].label)

function ConfigForm({ config, onChange }: ConfigProps<MoodConfig>) {
  return (
    <div className="space-y-3">
      <input className={inputCls} placeholder="Question" value={config.question} onChange={(e) => onChange({ ...config, question: e.target.value })} />
      <div className="flex gap-2">
        {(['traffic', 'thumbs'] as const).map((m) => (
          <button key={m} onClick={() => onChange({ ...config, mode: m })} className={`flex-1 rounded-xl border px-3 py-2 font-medium ${config.mode === m ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 dark:border-slate-700'}`}>
            {m === 'traffic' ? '🟢🟡🔴 Traffic light' : '👍👎 Thumbs'}
          </button>
        ))}
      </div>
    </div>
  )
}

function Display({ config, view, big }: DisplayProps<MoodConfig, MoodView>) {
  const vals = valuesFor(config.mode)
  const traffic = config.mode === 'traffic' || !!config.preset
  const tile = big ? (traffic ? 'h-14 w-14 text-5xl' : 'h-12 w-12 text-2xl') : traffic ? 'h-8 w-8 text-2xl' : 'h-6 w-6 text-xs'
  const fly = useFlyBetween<HTMLDivElement>([vals.map((v) => view.counts[v]).join(), config.mode])
  return (
    <div ref={fly} className="flex w-full flex-col gap-6">
      <h2 data-in className={`font-bold ${big ? 'text-6xl' : 'text-xl'}`}>{config.question}</h2>
      {/* negative left, neutral centre, positive right */}
      <div className={`grid items-start ${big ? 'gap-8' : 'gap-3'}`} style={{ gridTemplateColumns: `repeat(${vals.length}, minmax(0, 1fr))` }}>
        {vals.map((v) => (
          <div key={v} data-in className="flex flex-col items-center gap-3">
            <div className={`flex flex-wrap content-start justify-center ${big ? 'gap-2' : 'gap-1'}`}>
              {Array.from({ length: view.counts[v] }, (_, i) => (
                <span key={i} data-col={v} className={`flex items-center justify-center rounded-md leading-none ${traffic || config.preset ? '' : META[v].bg} ${tile}`} aria-hidden>{icon(config, v)}</span>
              ))}
            </div>
            <div className={`font-bold ${big ? 'text-7xl' : 'text-2xl'}`}><Num value={view.counts[v]} /></div>
            <div className={`opacity-70 ${big ? 'text-3xl' : 'text-sm'}`}>{icon(config, v)} {label(config, v)}</div>
          </div>
        ))}
      </div>
      <p data-in className={`mt-4 text-center opacity-40 ${big ? 'text-3xl' : 'text-sm'}`}><Num value={view.total} /> vote{view.total === 1 ? '' : 's'}</p>
    </div>
  )
}

function Voter({ config, view, send }: VoterProps<MoodConfig, MoodView, MoodAction>) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-2xl font-bold">{config.question}</h2>
      <div className="flex gap-3">
        {valuesFor(config.mode).map((v) => (
          <button
            key={v}
            onClick={() => send({ type: 'vote', value: v })}
            aria-label={label(config, v)}
            aria-pressed={view.mine === v}
            className={`flex flex-1 flex-col items-center gap-1 rounded-2xl border-4 bg-white py-6 text-5xl transition active:scale-95 dark:bg-slate-900 ${view.mine === v ? META[v].ring : 'border-transparent opacity-70'}`}
          >
            {icon(config, v)}
            <span className="text-sm font-semibold">{label(config, v)}</span>
          </button>
        ))}
      </div>
      {view.mine !== null && <p className="text-center text-slate-500">Vote recorded ✓ — tap another to change it</p>}
    </div>
  )
}

export const moodUI: PluginUI = { type: 'mood', icon: MoodIcon, name: 'Mood meter', blurb: 'Traffic light or thumbs; a tile per person', defaultConfig, ConfigForm, Display, Voter }
