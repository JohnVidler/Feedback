import { useState, type ReactNode } from 'react'
import { Button, GhostButton, Notice, Page } from '../components/ui.tsx'
import { getHostKey, joinHost, useRoom } from '../net.ts'
import { useHoldMode, useJoinMode, useJoinQr } from './Screen.tsx'
import { pluginByType, plugins } from '../plugins/index.ts'
import type { PluginUI } from '../plugins/types.ts'
import { type HistoryEntry, entryLabel, loadHistory, removeHistory, saveHistory, textField } from '../questionHistory.ts'

type Layout = 'desktop' | 'mobile'
const LAYOUT_KEY = 'manageLayout'
// Default from viewport width; an explicit choice is remembered per browser.
function useLayout(): [Layout, () => void] {
  const [layout, setLayout] = useState<Layout>(() => {
    try { const v = localStorage.getItem(LAYOUT_KEY); if (v === 'desktop' || v === 'mobile') return v } catch { /* ignore */ }
    return matchMedia('(min-width: 1024px)').matches ? 'desktop' : 'mobile'
  })
  const toggle = () => setLayout((l) => {
    const n = l === 'desktop' ? 'mobile' : 'desktop'
    try { localStorage.setItem(LAYOUT_KEY, n) } catch { /* ignore */ }
    return n
  })
  return [layout, toggle]
}

export function Manage({ code }: { code: string }) {
  const { state, error, socket } = useRoom(code, 'host')
  const [join, setJoin] = useJoinMode(code)
  const [held, setHeld] = useHoldMode(code)
  const [qr, setQr] = useJoinQr(code)
  const [picked, setPicked] = useState<PluginUI | null>(null)
  const [config, setConfig] = useState<unknown>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [layout, toggleLayout] = useLayout()

  if (!getHostKey(code)) return <Notice>This browser doesn’t manage room {code}.</Notice>
  if (error) return <Notice>{error}</Notice>
  if (!state) return <Notice>Connecting…</Notice>

  const active = state.activity && pluginByType(state.activity.type)
  const joinUrl = joinHost()
  const openScreen = () => window.open(`/screen/${code}`, '_blank', 'popup,width=1280,height=720')
  const field = textField(config)
  const choose = (p: PluginUI) => { setPicked(p); setConfig(structuredClone(p.defaultConfig)); setFormError(null); setHistory(loadHistory(p.type)) }
  const start = () => picked && socket?.emit('activity:start', { type: picked.type, config }, (r) => {
    if (r.ok) {
      if (field) saveHistory(picked.type, String((config as Record<string, unknown>)[field] ?? ''), config as Record<string, unknown>)
      setPicked(null); setFormError(null)
    } else setFormError(r.error)
  })

  const desktop = layout === 'desktop'
  const header: ReactNode = (
    <>
      <section className={`rounded-2xl bg-indigo-600 text-center text-white ${desktop ? 'p-3' : 'p-6'}`}>
        <p className={`opacity-80 ${desktop ? 'text-sm' : ''}`}>Join at {joinUrl} with code</p>
        <p className={`font-black tracking-widest ${desktop ? 'text-5xl' : 'text-7xl'}`}>{code}</p>
        <p className={desktop ? 'text-sm' : 'mt-2 text-xl'}>{state.users} connected</p>
      </section>
      <div className="flex gap-2">
        <Button className={`flex-1 ${desktop ? '!px-3 !py-1.5 !text-base' : ''}`} onClick={openScreen}>Open big screen ↗</Button>
        <button
          aria-pressed={join}
          onClick={() => setJoin(!join)}
          className={`rounded-xl border font-semibold transition ${desktop ? 'px-3 py-1.5 text-sm' : 'px-4 py-2'} ${join ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 hover:border-indigo-500 dark:border-slate-700'}`}
        >
          {join ? 'Hide join info' : 'Show join info'}
        </button>
        <button
          aria-pressed={qr}
          onClick={() => setQr(!qr)}
          className={`rounded-xl border font-semibold transition ${desktop ? 'px-3 py-1.5 text-sm' : 'px-4 py-2'} ${qr ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 hover:border-indigo-500 dark:border-slate-700'}`}
        >
          {qr ? 'QR on' : 'QR code'}
        </button>
        <button
          aria-pressed={state.reactions}
          onClick={() => socket?.emit('reactions:set', !state.reactions)}
          className={`rounded-xl border font-semibold transition ${desktop ? 'px-3 py-1.5 text-sm' : 'px-4 py-2'} ${state.reactions ? 'border-pink-600 bg-pink-600 text-white' : 'border-slate-300 hover:border-pink-500 dark:border-slate-700'}`}
        >
          {state.reactions ? '🎉 Reactions on' : 'Reactions'}
        </button>
      </div>
    </>
  )

  const running: ReactNode = active && state.activity && (
        <section className="flex flex-col gap-4 rounded-2xl border border-slate-300 p-4 dark:border-slate-700">
          <div className="flex flex-wrap gap-2">
            <GhostButton onClick={() => { choose(active); setConfig(structuredClone(state.activity!.config)) }}>＋ New instance…</GhostButton>
            <button
              aria-pressed={held}
              onClick={() => setHeld(!held)}
              className={`flex-1 rounded-xl border px-4 py-2 font-semibold transition ${held ? 'border-amber-500 bg-amber-500 text-white' : 'border-slate-300 hover:border-amber-500 dark:border-slate-700'}`}
            >
              {held ? '❓ Held — tap to reveal' : 'Hold answers'}
            </button>
            <button
              aria-pressed={state.closed}
              onClick={() => socket?.emit('activity:close', !state.closed)}
              className={`rounded-xl border px-4 py-2 font-semibold transition ${state.closed ? 'border-red-600 bg-red-600 text-white' : 'border-slate-300 hover:border-red-500 dark:border-slate-700'}`}
            >
              {state.closed ? '🔒 Closed — tap to reopen' : 'Close voting'}
            </button>
            <GhostButton onClick={() => { setHeld(false); socket?.emit('activity:reset') }}>↻ Reset votes</GhostButton>
          </div>
          <active.Display config={state.activity.config} view={state.activity.view} users={state.users} big={false} host={(a) => socket?.emit('activity:host', a)} />
          <div className="flex gap-2">
            <GhostButton onClick={() => { setHeld(false); socket?.emit('activity:stop') }}>Stop activity</GhostButton>
          </div>
        </section>
  )

  const form: ReactNode = picked && (
        <section className={`flex flex-col gap-3 ${desktop ? 'rounded-2xl border-2 border-indigo-500 p-6' : ''}`}>
          <h2 className={desktop ? 'text-2xl font-bold' : 'text-xl font-bold'}>{picked.name}</h2>
          <picked.ConfigForm config={config} onChange={setConfig} />
          {field && history.length > 0 && (
            <div className="flex flex-col gap-1">
              <p className="text-sm text-slate-500">Recent</p>
              <div className="flex flex-wrap gap-2">
                {history.map((e) => (
                  <span key={entryLabel(e)} className="inline-flex max-w-full items-center rounded-full border border-slate-300 dark:border-slate-700">
                    <button className="truncate py-1 pl-3 pr-2 text-left hover:text-indigo-600" title={entryLabel(e)} onClick={() => setConfig(e.config ? { ...(config as object), ...structuredClone(e.config) } : { ...(config as object), [field]: e.text })}>{entryLabel(e)}</button>
                    <button aria-label={`Forget “${entryLabel(e)}”`} className="py-1 pl-1 pr-3 text-slate-400 hover:text-red-600" onClick={() => setHistory(removeHistory(picked.type, e))}>×</button>
                  </span>
                ))}
              </div>
            </div>
          )}
          {formError && <p className="text-red-600">{formError}</p>}
          <div className="flex gap-2"><Button className="flex-1" onClick={start}>Start</Button><GhostButton onClick={() => setPicked(null)}>Cancel</GhostButton></div>
        </section>
  )

  const list: ReactNode = (
        <section className={`flex flex-col ${desktop ? 'gap-1' : 'gap-2'}`}>
          <h2 className={desktop ? 'px-2 text-sm font-semibold uppercase tracking-wide text-slate-500' : 'text-xl font-bold'}>{active ? 'Switch to…' : 'Start an activity'}</h2>
          {desktop ? (
            <ul className="flex flex-col divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-300 dark:divide-slate-800 dark:border-slate-700">
              {plugins.map((p) => {
                const sel = picked?.type === p.type
                return (
                  <li key={p.type}>
                    <button
                      aria-pressed={sel}
                      className={`flex w-full flex-col items-center px-3 py-1.5 text-center ${sel ? 'bg-indigo-50 dark:bg-slate-800' : 'hover:bg-indigo-50 dark:hover:bg-slate-800'}`}
                      onClick={() => choose(p)}
                    >
                      <b className="inline-flex items-center gap-2 font-semibold"><p.icon className="size-5" />{p.name}</b>
                      {sel && <span className="pb-1 text-sm text-slate-500">{p.blurb}</span>}
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : plugins.map((p) => (
            <button key={p.type} className="rounded-xl border border-slate-300 p-4 text-left hover:border-indigo-500 dark:border-slate-700" onClick={() => choose(p)}>
              <b className="flex items-center gap-2 text-lg"><p.icon className="size-6" />{p.name}</b><span className="text-slate-500">{p.blurb}</span>
            </button>
          ))}
        </section>
  )

  const tools: ReactNode = desktop ? list : picked ? form : list

  const toggle = (
    <div role="group" aria-label="Layout" className="inline-flex self-end rounded-lg border border-slate-300 p-0.5 text-sm dark:border-slate-700">
      {(['desktop', 'mobile'] as const).map((l) => (
        <button
          key={l}
          aria-pressed={layout === l}
          onClick={() => layout !== l && toggleLayout()}
          className={`rounded-md px-3 py-1 font-medium transition ${layout === l ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-indigo-600'}`}
        >
          {l === 'desktop' ? '🖥 Desktop' : '📱 Mobile'}
        </button>
      ))}
    </div>
  )

  if (!desktop) return <Page>{toggle}{header}{running}{tools}</Page>

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-7xl flex-col gap-4 p-6">
      {toggle}
      <div className="grid flex-1 grid-cols-[22rem_1fr] items-start gap-6 xl:grid-cols-[26rem_1fr]">
        <aside className="sticky top-6 flex max-h-[calc(100dvh-5rem)] flex-col gap-5 overflow-y-auto pr-1">{header}{tools}</aside>
        <div className="flex flex-col gap-6">
          {form}
          {running || (!form && (
            <div className="grid min-h-[50dvh] place-items-center rounded-2xl border border-dashed border-slate-300 p-8 text-xl text-slate-500 dark:border-slate-700">
              No activity running — pick one from the left.
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}
