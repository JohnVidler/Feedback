import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { animate } from 'animejs'
import { ModeTransition, Num, reduced } from '../components/anim.tsx'
import { joinHost, joinLink, useRoom } from '../net.ts'
import { QrCode } from '../components/QrCode.tsx'
import { pluginByType } from '../plugins/index.ts'
import { ReactionStream } from '../components/reactions.tsx'
import { questionOf, responseTotal } from '../holdInfo.ts'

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

/** Same-origin boolean flag shared between the manager and the big screen (BroadcastChannel). */
function useSharedFlag(name: string, code: string): [boolean, (v: boolean) => void] {
  const [on, setOn] = useState(false)
  const ch = useRef<BroadcastChannel | null>(null)
  useEffect(() => {
    const c = new BroadcastChannel(`${name}:${code}`)
    c.onmessage = (e) => setOn(!!e.data)
    ch.current = c
    return () => { c.close(); ch.current = null }
  }, [name, code])
  return [on, (v) => { setOn(v); ch.current?.postMessage(v) }]
}

/** Manager flips the big screen into "join information" mode (and back). */
export const useJoinMode = (code: string) => useSharedFlag('join-mode', code)
/** Manager shows a QR code on the join card. */
export const useJoinQr = (code: string) => useSharedFlag('join-qr', code)
/** Manager holds answers: the big screen is covered and frozen until released. */
export const useHoldMode = (code: string) => useSharedFlag('hold-mode', code)

/** Opaque "?" cover while answers are held. */
function HoldCover({ open, question, total }: { open: boolean; question: string | null; total: number | null }) {
  const [mounted, setMounted] = useState(open)
  const veil = useRef<HTMLDivElement>(null)
  if (open && !mounted) setMounted(true)
  useLayoutEffect(() => {
    const v = veil.current
    if (!v) return
    if (reduced()) { v.style.opacity = '1'; if (!open) setMounted(false); return }
    const a = animate(v, { opacity: open ? [0, 1] : 0, duration: open ? 300 : 500, ease: 'outQuad', onComplete: () => { if (!open) setMounted(false) } })
    return () => { a.pause() }
  }, [open, mounted])
  if (!mounted) return null
  return (
    <div ref={veil} className="absolute inset-0 z-20 flex items-center justify-center overflow-hidden bg-slate-950">
      <p className="absolute select-none text-[60vmin] font-black leading-none text-slate-900">?</p>
      <div className="relative flex max-w-full flex-col items-center gap-[4vmin] p-[6vmin] text-center">
        {question && <p className="text-[7vmin] font-bold leading-tight">{question}</p>}
        {total !== null && <p className="text-[4.5vmin] text-slate-400"><b className="text-[12vmin] leading-none text-white"><Num value={total} /></b><br />{total === 1 ? 'response' : 'responses'} so far</p>}
      </div>
    </div>
  )
}

/** Common overlay: each incoming vote is a dot flying in from off-screen to the centre, fading out as it arrives. */
function VoteFlight({ pulse }: { pulse: number }) {
  const [dots, setDots] = useState<{ id: number; x: number; y: number }[]>([])
  const seen = useRef(pulse)
  const id = useRef(0)
  useEffect(() => {
    const n = pulse - seen.current
    seen.current = pulse
    if (n <= 0 || reduced()) return
    const add = Array.from({ length: Math.min(n, 6) }, () => {
      // random point just off the viewport edge, as an offset from the centre in vw/vh
      const t = Math.random(), side = Math.floor(Math.random() * 4)
      const x = side === 0 ? -55 : side === 1 ? 55 : (t - 0.5) * 110
      const y = side === 2 ? -55 : side === 3 ? 55 : (t - 0.5) * 110
      return { id: id.current++, x, y }
    })
    setDots((d) => [...d, ...add])
  }, [pulse])
  return (
    <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
      {dots.map((d) => (
        <Dot key={d.id} x={d.x} y={d.y} done={() => setDots((all) => all.filter((o) => o.id !== d.id))} />
      ))}
    </div>
  )
}

function Dot({ x, y, done }: { x: number; y: number; done: () => void }) {
  const el = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const e = el.current
    if (!e) return
    const a = animate(e, {
      translateX: [`${x}vw`, '0vw'], translateY: [`${y}vh`, '0vh'],
      scale: [1, 0.3], opacity: [0.95, 0.95, 0], duration: 1100 + Math.random() * 500, ease: 'inQuad', onComplete: done,
    })
    return () => { a.pause() }
  }, [])
  return <span ref={el} className="absolute left-1/2 top-1/2 -ml-[2vmin] -mt-[2vmin] size-[4vmin] rounded-full bg-indigo-400 opacity-0 shadow-lg shadow-indigo-500/50" />
}

/** Join info as a card that drops over the current view (which dims behind it) and animates in/out. */
function JoinCard({ open, code, qr }: { open: boolean; code: string; qr: boolean }) {
  const [mounted, setMounted] = useState(open)
  const veil = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const first = useRef(true)
  if (open && !mounted) setMounted(true)
  useLayoutEffect(() => {
    const skip = first.current; first.current = false
    const v = veil.current, c = card.current
    if (!v || !c) return
    if (reduced() || (skip && open)) { v.style.opacity = '1'; c.style.opacity = '1'; return }
    if (open) {
      const a = animate(v, { opacity: [0, 1], duration: 300, ease: 'outQuad' })
      const b = animate(c, { opacity: [0, 1], translateY: [60, 0], scale: [0.9, 1], duration: 700, ease: 'outExpo' })
      return () => { a.pause(); b.pause() }
    }
    const a = animate(v, { opacity: 0, duration: 300, ease: 'inQuad', onComplete: () => setMounted(false) })
    const b = animate(c, { opacity: 0, translateY: 40, scale: 0.94, duration: 300, ease: 'inQuad' })
    return () => { a.pause(); b.pause() }
  }, [open, mounted])
  if (!mounted) return null
  return (
    <div ref={veil} className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/70 p-[4vmin] backdrop-blur-sm">
      <div ref={card} className="flex max-h-full max-w-full flex-col items-center gap-[3vmin] rounded-[1.2vmin] border border-white/10 bg-slate-900 px-[8vmin] py-[6vmin] text-center shadow-2xl shadow-black/60">
        <p className="text-[4vmin] text-slate-400">Join at</p>
        <p className="text-[9vmin] font-black leading-none">{joinHost()}</p>
        <p className="text-[4vmin] text-slate-400">with code</p>
        <p className="text-[18vmin] font-black leading-none tracking-widest">{code}</p>
        {qr && <QrCode text={joinLink(code)} className="size-[28vmin] rounded-[0.8vmin]" />}
      </div>
    </div>
  )
}

function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen()
  else void document.documentElement.requestFullscreen?.().catch(() => {})
}

/** Big-screen / projector view: 10ft rules — huge type, high contrast, no chrome. */
export function Screen({ code }: { code: string }) {
  const { state: live, error, socket } = useRoom(code, 'host')
  const [join, setJoin] = useJoinMode(code)
  const [held] = useHoldMode(code)
  const [qr] = useJoinQr(code)
  // While held, keep showing the snapshot taken when the hold began (re-taken if the activity itself changes).
  const frozen = useRef<{ key: string; state: typeof live } | null>(null)
  const liveKey = live?.activity ? `${live.activity.type}:${JSON.stringify(live.activity.config)}` : 'idle'
  if (!held) frozen.current = null
  else if (!frozen.current || frozen.current.key !== liveKey) frozen.current = { key: liveKey, state: live }
  const state = held && frozen.current ? frozen.current.state : live
  // Count live view changes (not activity switches) so the overlay can fly one dot in per vote.
  const [pulse, setPulse] = useState(0)
  const liveView = live?.activity ? JSON.stringify(live.activity.view) : ''
  const prevView = useRef(liveView)
  const noFlight = !!(live?.activity && pluginByType(live.activity.type)?.noVoteFlight)
  const prevKey = useRef(liveKey)
  useEffect(() => {
    if (prevKey.current === liveKey && !noFlight && prevView.current !== liveView) setPulse((p) => p + 1)
    prevKey.current = liveKey
    prevView.current = liveView
  }, [liveView, liveKey, noFlight])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase()
      if (key === 'j') setJoin(!join)
      if (key === 'f') toggleFullscreen()
    }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  })
  // Browsers only allow hiding the address bar via fullscreen, and only from a user gesture:
  // the first click on the big screen enters it (Esc leaves; F / double-click toggles).
  useEffect(() => {
    const once = () => { if (!document.fullscreenElement) toggleFullscreen() }
    addEventListener('pointerdown', once, { once: true })
    return () => removeEventListener('pointerdown', once)
  }, [])
  const plugin = state?.activity && pluginByType(state.activity.type)
  return (
    <div onDoubleClick={toggleFullscreen} className="relative flex h-dvh w-screen flex-col overflow-hidden bg-slate-950 p-[4vmin] text-white">
      {error || !state ? (
        <p className="m-auto text-5xl">{error ?? 'Connecting…'}</p>
      ) : (
        <>
          <>
          <Fit>
            <ModeTransition id={state.activity && plugin ? `${state.activity.type}:${JSON.stringify(state.activity.config)}` : 'idle'}>
            {state.activity && plugin ? (
              <plugin.Display config={state.activity.config} view={state.activity.view} users={state.users} big />
            ) : (
              <p data-in className="w-full text-center font-bold"><span className="text-[7vmin] text-slate-300">{joinHost()}</span><br /><span className="text-[16vmin] leading-tight tracking-widest">{code}</span><br /><span className="text-4xl font-normal text-slate-400">Waiting for the presenter to start something…</span></p>
            )}
            </ModeTransition>
          </Fit>
          <footer className="flex items-baseline justify-between text-3xl text-slate-400">
            <span>{state.activity && <>code <b className="text-6xl tracking-widest text-white">{code}</b></>}</span>
            <span><b className="text-5xl text-white"><Num value={state.users} /></b> connected</span>
          </footer>
          <JoinCard open={join} code={code} qr={qr} />
          <HoldCover open={held} question={live?.activity ? questionOf(live.activity.config) : null} total={live?.activity ? responseTotal(live.activity.type, live.activity.view) : null} />
          <VoteFlight pulse={pulse} />
          {live?.reactions && <ReactionStream socket={socket} />}
          </>
        </>
      )}
    </div>
  )
}
