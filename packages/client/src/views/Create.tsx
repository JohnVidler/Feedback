import { useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { Notice } from '../components/ui.tsx'
import { setHostKey } from '../net.ts'
import { navigate } from '../router.ts'

export function Create() {
  const [error, setError] = useState<string | null>(null)
  const started = useRef(false)
  useEffect(() => {
    if (started.current) return
    started.current = true
    const socket = io()
    socket.emit('room:create', (r: { ok: boolean; code?: string; hostKey?: string; error?: string }) => {
      socket.disconnect()
      if (r.ok && r.code && r.hostKey) { setHostKey(r.code, r.hostKey); navigate(`/manage/${r.code}`, true) }
      else setError(r.error ?? 'Could not create a room')
    })
  }, [])
  return <Notice>{error ?? 'Creating room…'}</Notice>
}
