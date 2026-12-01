import { useState } from 'react'
import { Button, GhostButton, Notice, Page } from '../components/ui.tsx'
import { getHostKey, useRoom } from '../net.ts'
import { pluginByType, plugins } from '../plugins/index.ts'
import type { PluginUI } from '../plugins/types.ts'

export function Manage({ code }: { code: string }) {
  const { state, error, socket } = useRoom(code, 'host')
  const [picked, setPicked] = useState<PluginUI | null>(null)
  const [config, setConfig] = useState<unknown>(null)
  const [formError, setFormError] = useState<string | null>(null)

  if (!getHostKey(code)) return <Notice>This browser doesn’t manage room {code}.</Notice>
  if (error) return <Notice>{error}</Notice>
  if (!state) return <Notice>Connecting…</Notice>

  const active = state.activity && pluginByType(state.activity.type)
  const joinUrl = `${location.host}/`
  const openScreen = () => window.open(`/screen/${code}`, `screen-${code}`, 'popup,width=1280,height=720')
  const start = () => picked && socket?.emit('activity:start', { type: picked.type, config }, (r) => {
    if (r.ok) { setPicked(null); setFormError(null) } else setFormError(r.error)
  })

  return (
    <Page>
      <section className="rounded-2xl bg-indigo-600 p-6 text-center text-white">
        <p className="opacity-80">Join at {joinUrl} with code</p>
        <p className="text-7xl font-black tracking-widest">{code}</p>
        <p className="mt-2 text-xl">{state.users} connected</p>
      </section>
      <Button onClick={openScreen}>Open big screen ↗</Button>

      {active && state.activity && (
        <section className="flex flex-col gap-4 rounded-2xl border border-slate-300 p-4 dark:border-slate-700">
          <active.Display config={state.activity.config} view={state.activity.view} users={state.users} big={false} host={(a) => socket?.emit('activity:host', a)} />
          <GhostButton onClick={() => socket?.emit('activity:stop')}>Stop activity</GhostButton>
        </section>
      )}

      {picked ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-bold">{picked.name}</h2>
          <picked.ConfigForm config={config} onChange={setConfig} />
          {formError && <p className="text-red-600">{formError}</p>}
          <div className="flex gap-2"><Button className="flex-1" onClick={start}>Start</Button><GhostButton onClick={() => setPicked(null)}>Cancel</GhostButton></div>
        </section>
      ) : (
        <section className="flex flex-col gap-2">
          <h2 className="text-xl font-bold">{active ? 'Switch to…' : 'Start an activity'}</h2>
          {plugins.map((p) => (
            <button key={p.type} className="rounded-xl border border-slate-300 p-4 text-left hover:border-indigo-500 dark:border-slate-700" onClick={() => { setPicked(p); setConfig(structuredClone(p.defaultConfig)); setFormError(null) }}>
              <b className="block text-lg">{p.name}</b><span className="text-slate-500">{p.blurb}</span>
            </button>
          ))}
        </section>
      )}
    </Page>
  )
}
