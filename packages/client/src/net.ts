import { useEffect, useState } from 'react'
import { io, type Socket } from 'socket.io-client'
import type { ClientToServer, RoomState, ServerToClient } from '@feedback/shared'

export type AppSocket = Socket<ServerToClient, ClientToServer>

const safe = {
  get: (k: string) => { try { return localStorage.getItem(k) } catch { return null } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* private mode */ } },
}

/** One anonymous id per browser (shared by all its tabs), so extra tabs don't add extra votes. */
export function clientId(): string {
  // Dev only (vite dev server): one id per tab so many tabs can act as many users.
  if (import.meta.env.DEV) {
    try {
      let tab = sessionStorage.getItem('clientId')
      if (!tab) { tab = crypto.randomUUID(); sessionStorage.setItem('clientId', tab) }
      return tab
    } catch { return crypto.randomUUID() }
  }
  let id = safe.get('clientId')
  if (!id) { id = crypto.randomUUID(); safe.set('clientId', id) }
  return id
}
export const getHostKey = (code: string) => safe.get(`hostKey:${code}`)
export const setHostKey = (code: string, key: string) => safe.set(`hostKey:${code}`, key)

export type Role = 'voter' | 'host'
export interface RoomConn { state: RoomState | null; error: string | null; socket: AppSocket | null }

/** Connects to a room (re-attaching automatically after reconnects) and tracks its live state. */
export function useRoom(code: string, role: Role): RoomConn {
  const [state, setState] = useState<RoomState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [sock, setSock] = useState<AppSocket | null>(null)

  useEffect(() => {
    const socket: AppSocket = io()
    setSock(socket)
    const attach = () => {
      const done = (r: { ok: boolean; error?: string }) => setError(r.ok ? null : (r as { error: string }).error)
      if (role === 'voter') socket.emit('room:join', { code, clientId: clientId() }, done)
      else socket.emit('host:attach', { code, hostKey: getHostKey(code) ?? '' }, done)
    }
    socket.on('connect', attach)
    socket.on('room:state', setState)
    socket.on('room:closed', (reason) => { setError(`This room has closed (${reason.toLowerCase()})`); setState(null) })
    return () => { socket.disconnect(); setSock(null) }
  }, [code, role])

  return { state, error, socket: sock }
}

/** Address shown for joining: server `JOIN_URL` env (via /config.js) or the browser's host. */
export const joinHost = (): string =>
  ((window as unknown as { __JOIN_URL__?: string }).__JOIN_URL__ || location.host).replace(/^https?:\/\//, '').replace(/\/$/, '')

/** Full voter URL for a room (used for the join QR code): server `JOIN_URL` if set (scheme optional), else this origin. */
export const joinLink = (code: string): string => {
  const raw = ((window as unknown as { __JOIN_URL__?: string }).__JOIN_URL__ || '').replace(/\/$/, '')
  const base = raw ? (/^https?:\/\//.test(raw) ? raw : `${location.protocol}//${raw}`) : location.origin
  return `${base}/r/${code}`
}
