export interface ActivityInfo {
  type: string
  config: any
  view: any
}

export interface RoomState {
  code: string
  users: number
  expiresAt: number
  activity: ActivityInfo | null
}

export type Ack<T = object> = ({ ok: true } & T) | { ok: false; error: string }

/** Client -> server events */
export interface ClientToServer {
  'room:create': (cb: (r: Ack<{ code: string; hostKey: string }>) => void) => void
  'room:join': (p: { code: string; clientId: string }, cb: (r: Ack) => void) => void
  'host:attach': (p: { code: string; hostKey: string }, cb: (r: Ack) => void) => void
  'activity:start': (p: { type: string; config: unknown }, cb: (r: Ack) => void) => void
  'activity:stop': () => void
  /** Ack is `{ok:false, error}` with a generic message when the text is rejected. */
  /** Host-only moderation action, handled by the activity's `hostReduce`. */
  'activity:host': (action: unknown) => void
  'activity:act': (action: unknown, cb?: (r: Ack) => void) => void
}

/** Server -> client events */
export interface ServerToClient {
  'room:state': (s: RoomState) => void
  'room:closed': (reason: string) => void
}

export const ROOM_MAX_AGE_MS = 12 * 60 * 60 * 1000
export const ROOM_EMPTY_GRACE_MS = 60 * 1000
