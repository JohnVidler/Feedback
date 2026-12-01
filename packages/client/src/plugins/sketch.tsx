import { useEffect, useRef, useState } from 'react'
import type { SketchAction, SketchConfig, SketchView } from '@feedback/shared'
import { Button, GhostButton, inputCls } from '../components/ui.tsx'
import type { ConfigProps, DisplayProps, PluginUI, VoterProps } from './types.ts'

const PALETTE = ['#111827', '#6b7280', '#f9fafb', '#ef4444', '#f97316', '#facc15', '#84cc16', '#10b981', '#06b6d4', '#3b82f6', '#6366f1', '#a855f7', '#ec4899', '#92400e', '#fda4af', '#bae6fd']

function ConfigForm({ config, onChange }: ConfigProps<SketchConfig>) {
  const num = (k: 'size' | 'lockSec', v: string) => onChange({ ...config, [k]: Number(v) })
  return (
    <div className="flex flex-col gap-3">
      <input className={inputCls} placeholder="Prompt (e.g. Draw our mascot)" value={config.prompt} onChange={(e) => onChange({ ...config, prompt: e.target.value })} />
      <label className="flex items-center justify-between gap-3 text-sm">Canvas size (8–64 px square)
        <input type="number" min={8} max={64} className={`${inputCls} w-24`} value={config.size} onChange={(e) => num('size', e.target.value)} />
      </label>
      <label className="flex items-center justify-between gap-3 text-sm">Seconds between pixels per person
        <input type="number" min={0} max={120} className={`${inputCls} w-24`} value={config.lockSec} onChange={(e) => num('lockSec', e.target.value)} />
      </label>
    </div>
  )
}

function Canvas({ view, sel, onPick, className = '' }: { view: SketchView; sel?: { x: number; y: number } | null; onPick?: (x: number, y: number) => void; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const n = view.size
  useEffect(() => {
    const c = ref.current?.getContext('2d')
    if (!c) return
    c.fillStyle = '#ffffff'
    c.fillRect(0, 0, n, n)
    for (let i = 0; i < view.pixels.length; i++) {
      const ch = view.pixels[i]
      if (ch === '.') continue
      c.fillStyle = PALETTE[parseInt(ch, 16)] ?? '#000'
      c.fillRect(i % n, Math.floor(i / n), 1, 1)
    }
  }, [view.pixels, n])
  return (
    <div className={`relative aspect-square w-full overflow-hidden rounded-lg bg-white shadow ${className}`}>
      <canvas
        ref={ref} width={n} height={n}
        className={`h-full w-full ${onPick ? 'cursor-crosshair touch-none' : ''}`}
        style={{ imageRendering: 'pixelated' }}
        onPointerDown={onPick && ((e) => {
          const r = e.currentTarget.getBoundingClientRect()
          onPick(Math.min(n - 1, Math.floor(((e.clientX - r.left) / r.width) * n)), Math.min(n - 1, Math.floor(((e.clientY - r.top) / r.height) * n)))
        })}
      />
      {sel && <div className="pointer-events-none absolute border-2 border-black outline outline-1 outline-white" style={{ left: `${(sel.x / n) * 100}%`, top: `${(sel.y / n) * 100}%`, width: `${100 / n}%`, height: `${100 / n}%` }} />}
    </div>
  )
}

function Display({ config, view, big, host }: DisplayProps<SketchConfig, SketchView>) {
  return (
    <div className={`flex w-full items-center gap-8 ${big ? 'flex-row' : 'flex-col'}`}>
      <div className={big ? 'h-[80vh] w-[80vh] shrink-0' : 'w-full max-w-md'}><Canvas view={view} /></div>
      <div className="flex flex-col gap-4">
        <h2 data-in className={`font-bold ${big ? 'text-6xl' : 'text-xl'}`}>{config.prompt}</h2>
        {view.frozen && <p className={`opacity-70 ${big ? 'text-4xl' : ''}`}>Canvas frozen</p>}
        {host && (
          <div className="flex gap-2">
            <GhostButton onClick={() => host({ type: 'freeze', frozen: !view.frozen })}>{view.frozen ? 'Unfreeze' : 'Freeze'}</GhostButton>
            <GhostButton onClick={() => { if (confirm('Clear the whole canvas?')) host({ type: 'clear' }) }}>Clear</GhostButton>
          </div>
        )}
      </div>
    </div>
  )
}

function Voter({ config, view, send }: VoterProps<SketchConfig, SketchView, SketchAction>) {
  const [sel, setSel] = useState<{ x: number; y: number } | null>(null)
  const [color, setColor] = useState(3)
  const [until, setUntil] = useState(0)
  const [, tick] = useState(0)
  // waitMs is relative to when the server projected it; anchor to our receipt time.
  useEffect(() => { setUntil(Date.now() + view.waitMs) }, [view.waitMs, view.pixels])
  const left = Math.max(0, until - Date.now())
  useEffect(() => {
    if (left <= 0) return
    const t = setInterval(() => tick((v) => v + 1), 250)
    return () => clearInterval(t)
  }, [left > 0, until])
  const ready = left <= 0 && !view.frozen && !!sel
  const place = () => {
    if (!sel || !ready) return
    send({ type: 'pixel', x: sel.x, y: sel.y, color })
    setUntil(Date.now() + view.lockSec * 1000)
  }
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-2xl font-bold">{config.prompt}</h2>
      <Canvas view={view} sel={sel} onPick={(x, y) => setSel({ x, y })} />
      <div className="grid grid-cols-8 gap-2">
        {PALETTE.map((c, i) => (
          <button key={c} aria-label={`Colour ${i + 1}`} onClick={() => setColor(i)} className={`aspect-square rounded-md border ${color === i ? 'ring-4 ring-indigo-500' : 'border-slate-300'}`} style={{ background: c }} />
        ))}
      </div>
      <Button disabled={!ready} onClick={place}>
        {view.frozen ? 'Canvas frozen' : left > 0 ? `Wait ${Math.ceil(left / 1000)}s` : sel ? 'Place pixel' : 'Tap the canvas to pick a spot'}
      </Button>
    </div>
  )
}

export const sketchUI: PluginUI = { type: 'sketch', name: 'Collective sketch', blurb: 'Everyone places pixels on a shared low-res canvas', defaultConfig: { prompt: '', size: 32, lockSec: 5 }, ConfigForm, Display, Voter }
