import { randomBytes, randomInt } from 'node:crypto'
import { activities, ROOM_EMPTY_GRACE_MS, ROOM_MAX_AGE_MS, type RoomState } from '@feedback/shared'

export interface Conn { clientId: string | null; host: boolean }

export interface Room {
  code: string
  hostKey: string
  createdAt: number
  conns: Map<string, Conn> // socket id -> identity
  activity: { type: string; config: unknown; state: unknown } | null
  emptyTimer?: NodeJS.Timeout
  maxTimer?: NodeJS.Timeout
  dirty: boolean
  reactions: boolean
  /** clientId -> server time of last accepted reaction */
  lastReaction: Map<string, number>
  reactionSeq: number
  /** Short ring buffer of recent reactions (in memory only, dropped with the room) */
  recentReactions: { id: number; emoji: string; at: number }[]
  closed: boolean
}

const rooms = new Map<string, Room>()

/** Timestamped server event log (lifecycle events only; never per-vote). */
export const log = (msg: string) => console.log(`${new Date().toISOString()} ${msg}`)

export const getRoom = (code: string) => rooms.get(code)

export function createRoom(onExpire: (r: Room, reason: string) => void): Room | null {
  if (rooms.size >= 9000) return null
  let code: string
  do code = String(randomInt(1000, 10000)); while (rooms.has(code))
  const room: Room = { code, hostKey: randomBytes(16).toString('hex'), createdAt: Date.now(), conns: new Map(), activity: null, dirty: false, reactions: false, lastReaction: new Map(), reactionSeq: 0, recentReactions: [], closed: false }
  room.maxTimer = setTimeout(() => destroy(room, 'Room time limit reached', onExpire), ROOM_MAX_AGE_MS)
  room.emptyTimer = setTimeout(() => destroy(room, 'Room empty', onExpire), ROOM_EMPTY_GRACE_MS)
  rooms.set(code, room)
  log(`room ${code} created (${rooms.size} active)`)
  return room
}

function destroy(room: Room, reason: string, onExpire: (r: Room, reason: string) => void) {
  clearTimeout(room.emptyTimer); clearTimeout(room.maxTimer)
  if (rooms.delete(room.code)) {
    log(`room ${room.code} destroyed: ${reason} (age ${Math.round((Date.now() - room.createdAt) / 1000)}s, ${rooms.size} active)`)
    onExpire(room, reason)
  }
}

/** Call after a conn is added/removed. Starts or cancels the empty-room countdown. */
export function touchPresence(room: Room, onExpire: (r: Room, reason: string) => void) {
  clearTimeout(room.emptyTimer)
  if (room.conns.size === 0) room.emptyTimer = setTimeout(() => destroy(room, 'Everyone left', onExpire), ROOM_EMPTY_GRACE_MS)
}

export const userCount = (room: Room) =>
  new Set([...room.conns.values()].filter((c) => !c.host && c.clientId).map((c) => c.clientId)).size

export function viewFor(room: Room, clientId: string | null): RoomState {
  let activity: RoomState['activity'] = null
  if (room.activity) {
    const def = activities[room.activity.type]
    activity = { type: room.activity.type, config: room.activity.config, view: def.project(room.activity.state, clientId, room.activity.config, Date.now()) }
  }
  return { code: room.code, users: userCount(room), expiresAt: room.createdAt + ROOM_MAX_AGE_MS, activity, closed: room.closed, reactions: room.reactions }
}
