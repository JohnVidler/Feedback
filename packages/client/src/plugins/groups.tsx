import { useEffect } from 'react'
import type { GroupsAction, GroupsConfig, GroupsView } from '@feedback/shared'
import { Button, GhostButton, inputCls } from '../components/ui.tsx'
import type { ConfigProps, DisplayProps, PluginUI, VoterProps } from './types.ts'
import { GroupsIcon } from './icons.tsx'

function ConfigForm({ config, onChange }: ConfigProps<GroupsConfig>) {
  const set = (p: Partial<GroupsConfig>) => onChange({ ...config, ...p })
  return (
    <div className="flex flex-col gap-3">
      <input className={inputCls} placeholder="Prompt (e.g. Find your group)" value={config.prompt} onChange={(e) => set({ prompt: e.target.value })} />
      <div className="flex gap-2">
        {(['size', 'count'] as const).map((m) => (
          <GhostButton key={m} type="button" className={config.mode === m ? 'bg-slate-200 dark:bg-slate-700' : ''} onClick={() => set({ mode: m })}>
            {m === 'size' ? 'Group size' : 'Number of groups'}
          </GhostButton>
        ))}
      </div>
      <label className="flex items-center gap-2">
        {config.mode === 'size' ? 'People per group' : 'Number of groups'}
        <input className={`${inputCls} w-24`} type="number" min={config.mode === 'size' ? 1 : 2} max={config.mode === 'size' ? 100 : 60} value={config.n} onChange={(e) => set({ n: Number(e.target.value) })} />
      </label>
    </div>
  )
}

function Display({ config, view, big, host }: DisplayProps<GroupsConfig, GroupsView>) {
  return (
    <div className="flex w-full flex-col gap-6">
      <h2 data-in className={`font-bold ${big ? 'text-6xl' : 'text-xl'}`}>{config.prompt}</h2>
      {view.total === 0 ? <p className={`opacity-60 ${big ? 'text-4xl' : ''}`}>Waiting for people to join…</p> : (
        <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${big ? 220 : 110}px, 1fr))` }}>
          {view.counts.map((c, i) => (
            <div key={i} data-in className="flex flex-col items-center rounded-2xl bg-indigo-500/15 p-4 ring-1 ring-indigo-400/30">
              <span className={`opacity-70 ${big ? 'text-3xl' : 'text-sm'}`}>Group {i + 1}</span>
              <span className={`font-bold tabular-nums ${big ? 'text-8xl' : 'text-3xl'}`}>{c}</span>
            </div>
          ))}
        </div>
      )}
      <p className={`mt-4 text-center opacity-40 ${big ? 'text-3xl' : ''}`}>{view.total} {view.total === 1 ? 'person' : 'people'} in {view.counts.length} groups</p>
      {host && <div><Button disabled={!view.total} onClick={() => host({ type: 'reshuffle' })}>Reshuffle</Button></div>}
    </div>
  )
}

function Voter({ config, view, send }: VoterProps<GroupsConfig, GroupsView, GroupsAction>) {
  const joined = view.mine !== null
  useEffect(() => { if (!joined) send({ type: 'join' }) }, [joined, send])
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <h2 className="text-2xl font-bold">{config.prompt}</h2>
      {joined ? (
        <>
          <p className="text-xl text-slate-500">You’re in</p>
          <p key={view.seq} className="text-7xl font-bold text-indigo-500">group {view.mine! + 1}</p>
        </>
      ) : <p className="text-slate-500">Joining…</p>}
    </div>
  )
}

export const groupsUI: PluginUI = {
  type: 'groups', icon: GroupsIcon, name: 'Group maker', blurb: 'Randomly split everyone into groups',
  defaultConfig: { prompt: '', mode: 'size', n: 3 },
  ConfigForm, Display, Voter,
}
