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
  /** Live reactions overlay enabled by the presenter (room-level, not an activity). */
  reactions: boolean
  /** Host has closed voting: `activity:act` is rejected, voters see a closed state. */
  closed: boolean
}

/** Only these emoji are accepted as reactions (server-validated). */
export const REACTION_EMOJIS = ['👍', '👎', '❤️', '😂', '😮', '🎉', '👏', '🤔', '😕', '🔥'] as const
/** Minimum gap between one client's reactions, enforced with server time. */
export const REACTION_MIN_GAP_MS = 700
/** Server ring buffer for replay to a newly attached host/screen: max age and max entries. */
export const REACTION_BUFFER_MS = 5000
export const REACTION_BUFFER_MAX = 30

export type Ack<T = object> = ({ ok: true } & T) | { ok: false; error: string }

/** Client -> server events */
export interface ClientToServer {
  'room:create': (cb: (r: Ack<{ code: string; hostKey: string }>) => void) => void
  'room:join': (p: { code: string; clientId: string }, cb: (r: Ack) => void) => void
  'host:attach': (p: { code: string; hostKey: string }, cb: (r: Ack) => void) => void
  'activity:start': (p: { type: string; config: unknown }, cb: (r: Ack) => void) => void
  'activity:stop': () => void
  /** Host toggles voting closed/open. */
  'activity:close': (closed: boolean) => void
  /** Host re-inits the current activity state with the same config. */
  'activity:reset': () => void
  /** Ack is `{ok:false, error}` with a generic message when the text is rejected. */
  /** Host-only moderation action, handled by the activity's `hostReduce`. */
  'activity:host': (action: unknown) => void
  /** Host-only: toggle the live reactions overlay. */
  'reactions:set': (on: boolean) => void
  /** Voter: send one reaction emoji. Dropped when off, invalid or too fast. */
  'reaction:send': (emoji: string, cb?: (r: Ack) => void) => void
  /** Host-only: ask for the recent-reactions buffer (screen asks on mount). */
  'reactions:replay': () => void
  'activity:act': (action: unknown, cb?: (r: Ack) => void) => void
}

/** Server -> client events */
export interface ServerToClient {
  'room:state': (s: RoomState) => void
  /** Transient reaction for host sockets (big screen); never stored. */
  'reaction': (r: { id: number; emoji: string }) => void
  /** Recent reactions for a freshly attached host/screen; `age` = ms since sent (<= REACTION_BUFFER_MS). */
  'reaction:replay': (rs: { id: number; emoji: string; age: number }[]) => void
  'room:closed': (reason: string) => void
}

export const ROOM_MAX_AGE_MS = 12 * 60 * 60 * 1000
export const ROOM_EMPTY_GRACE_MS = 60 * 1000
