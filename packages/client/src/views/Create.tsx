import { useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { Button, GhostButton, Notice, Page } from '../components/ui.tsx'
import { PRESETS, type Preset } from '../presets.ts'
import { pluginByType } from '../plugins/index.ts'
import { setHostKey } from '../net.ts'
import { navigate } from '../router.ts'

type Ack = { ok: boolean; code?: string; hostKey?: string; error?: string }

export function Create() {
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const started = useRef(false)
  const create = (preset?: Preset) => {
    if (started.current) return
    started.current = true
    setBusy(true)
    const socket = io()
    const fail = (m?: string) => { socket.disconnect(); started.current = false; setBusy(false); setError(m ?? 'Could not create a room') }
    socket.emit('room:create', (r: Ack) => {
      if (!r.ok || !r.code || !r.hostKey) return fail(r.error)
      const { code, hostKey } = r
      const done = () => { socket.disconnect(); setHostKey(code, hostKey); navigate(`/manage/${code}`, true) }
      if (!preset) return done()
      // Attach as host on this socket so we may start the preset activity; the room outlives the disconnect (grace period).
      socket.emit('host:attach', { code, hostKey }, (a: Ack) => {
        if (!a.ok) return fail(a.error)
        socket.emit('activity:start', { type: preset.type, config: preset.config }, (s: Ack) => (s.ok ? done() : fail(s.error)))
      })
    })
  }
  if (busy) return <Notice>Creating room…</Notice>
  return (
    <Page>
      <h1 className="text-3xl font-bold">New room</h1>
      {error && <p className="text-rose-600">{error}</p>}
      <Button onClick={() => create()}>Blank room</Button>
      <p className="text-slate-500">…or start with a one-tap preset</p>
      <div className="grid grid-cols-2 gap-3">
        {PRESETS.map((p) => (
          <GhostButton key={p.id} onClick={() => create(p)} className="flex flex-col items-center gap-1 py-4 text-lg font-semibold">
            <span className="text-3xl">{p.icon ?? (Icon => Icon && <Icon />)(pluginByType(p.type)?.icon)}</span>{p.label}
          </GhostButton>
        ))}
      </div>
    </Page>
  )
}
