import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { ModeTransition, Num } from '../components/anim.tsx'
import { useRoom } from '../net.ts'
import { pluginByType } from '../plugins/index.ts'

/** Centres children in the available box and scales them down (never up) so they can never overflow it. */
function Fit({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const b = box.current, i = inner.current
    if (!b || !i) return
    const fit = () => {
      const w = b.clientWidth, h = b.clientHeight
      const iw = i.scrollWidth, ih = i.offsetHeight
      const s = Math.min(1, w / (iw || 1), h / (ih || 1))
      i.style.transform = `translate(${(w - iw * s) / 2}px, ${(h - ih * s) / 2}px) scale(${s})`
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(b); ro.observe(i)
    return () => ro.disconnect()
  })
  return (
    <div ref={box} className="relative min-h-0 flex-1 overflow-hidden">
      <div ref={inner} className="absolute left-0 top-0 w-full origin-top-left">{children}</div>
    </div>
  )
}

/** Big-screen / projector view: 10ft rules — huge type, high contrast, no chrome. */
export function Screen({ code }: { code: string }) {
  const { state, error } = useRoom(code, 'host')
  const plugin = state?.activity && pluginByType(state.activity.type)
  return (
    <div className="flex h-dvh w-screen flex-col overflow-hidden bg-slate-950 p-[4vmin] text-white">
      {error || !state ? (
        <p className="m-auto text-5xl">{error ?? 'Connecting…'}</p>
      ) : (
        <>
          <header className="flex items-baseline justify-between text-3xl text-slate-400">
            <span>Join at <b className="text-white">{location.host}</b> · code <b className="text-6xl tracking-widest text-white">{code}</b></span>
            <span><b className="text-5xl text-white"><Num value={state.users} /></b> connected</span>
          </header>
          <Fit>
            <ModeTransition id={state.activity && plugin ? `${state.activity.type}:${JSON.stringify(state.activity.config)}` : 'idle'}>
            {state.activity && plugin ? (
              <plugin.Display config={state.activity.config} view={state.activity.view} users={state.users} big />
            ) : (
              <p data-in className="w-full text-center text-7xl font-bold">Room <span className="tracking-widest">{code}</span><br /><span className="text-4xl font-normal text-slate-400">Waiting for the presenter to start something…</span></p>
            )}
            </ModeTransition>
          </Fit>
        </>
      )}
    </div>
  )
}
