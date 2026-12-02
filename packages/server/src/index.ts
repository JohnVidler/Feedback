import { createServer } from 'node:http'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { Server } from 'socket.io'
import { activities, REACTION_BUFFER_MAX, REACTION_BUFFER_MS, REACTION_EMOJIS, REACTION_MIN_GAP_MS, type ClientToServer, type ServerToClient } from '@feedback/shared'
import { isBad } from './badwords.ts'
import { createRoom, getRoom, log, touchPresence, userCount, viewFor, type Room } from './rooms.ts'

const app = express()
const http = createServer(app)
const io = new Server<ClientToServer, ServerToClient>(http, { maxHttpBufferSize: 1e5 })

// Runtime config for the client (JOIN_URL overrides the address shown for joining).
app.get('/config.js', (_req, res) => {
  res.type('js').set('Cache-Control', 'no-store').send(`window.__JOIN_URL__=${JSON.stringify(process.env.JOIN_URL ?? '')}`)
})

const clientDir = fileURLToPath(new URL('../../client/dist', import.meta.url))
if (existsSync(clientDir)) {
  app.use(express.static(clientDir))
  app.get(/.*/, (_req, res) => res.sendFile('index.html', { root: clientDir })) // SPA fallback
}

const onExpire = (room: Room, reason: string) => {
  io.to(room.code).emit('room:closed', reason)
  io.in(room.code).disconnectSockets(true)
}

/** Coalesce bursts of votes into one broadcast per ~150ms per room. */
function scheduleBroadcast(room: Room) {
  if (room.dirty) return
  room.dirty = true
  setTimeout(() => {
    room.dirty = false
    for (const [id, conn] of room.conns) io.sockets.sockets.get(id)?.emit('room:state', viewFor(room, conn.clientId))
  }, 150)
}

io.on('connection', (socket) => {
  let room: Room | undefined
  const join = (r: Room, clientId: string | null, host: boolean) => {
    leave()
    room = r
    r.conns.set(socket.id, { clientId, host })
    log(`room ${r.code} join: ${host ? 'host/screen' : `voter ${clientId?.slice(0, 8)}`} (${r.conns.size} conns, ${userCount(r)} users)`)
    void socket.join(r.code)
    touchPresence(r, onExpire)
    scheduleBroadcast(r)
  }
  const leave = () => {
    if (!room) return
    const conn = room.conns.get(socket.id)
    room.conns.delete(socket.id)
    log(`room ${room.code} leave: ${conn?.host ? 'host/screen' : `voter ${conn?.clientId?.slice(0, 8)}`} (${room.conns.size} conns, ${userCount(room)} users)`)
    touchPresence(room, onExpire)
    scheduleBroadcast(room)
    room = undefined
  }
  const isHost = () => !!room && room.conns.get(socket.id)?.host === true

  socket.on('room:create', (cb) => {
    const r = createRoom(onExpire)
    if (!r) return cb({ ok: false, error: 'Server is full' })
    cb({ ok: true, code: r.code, hostKey: r.hostKey })
  })

  socket.on('room:join', (p, cb) => {
    const r = typeof p?.code === 'string' ? getRoom(p.code) : undefined
    const id = typeof p?.clientId === 'string' ? p.clientId.slice(0, 64) : ''
    if (!r) return cb({ ok: false, error: 'No such room' })
    if (!id) return cb({ ok: false, error: 'Bad client id' })
    join(r, id, false)
    cb({ ok: true })
  })

  socket.on('host:attach', (p, cb) => {
    const r = typeof p?.code === 'string' ? getRoom(p.code) : undefined
    if (!r || p.hostKey !== r.hostKey) return cb({ ok: false, error: 'No such room' })
    join(r, null, true)
    cb({ ok: true })
  })

  socket.on('activity:start', (p, cb) => {
    if (!room || !isHost()) return cb({ ok: false, error: 'Not allowed' })
    const def = activities[p?.type]
    if (!def) return cb({ ok: false, error: 'Unknown activity' })
    try {
      const config = def.parseConfig(p.config)
      room.activity = { type: def.type, config, state: def.init(config) }
      room.closed = false
      log(`room ${room.code} activity started: ${def.type}`)
      scheduleBroadcast(room)
      cb({ ok: true })
    } catch (e) {
      cb({ ok: false, error: e instanceof Error ? e.message : 'Invalid config' })
    }
  })

  socket.on('activity:stop', () => {
    if (!room || !isHost()) return
    if (room.activity) log(`room ${room.code} activity stopped: ${room.activity.type}`)
    room.activity = null
    room.closed = false
    scheduleBroadcast(room)
  })

  socket.on('activity:close', (closed) => {
    if (!room || !isHost()) return
    room.closed = closed === true
    scheduleBroadcast(room)
  })

  socket.on('activity:reset', () => {
    if (!room?.activity || !isHost()) return
    room.activity.state = activities[room.activity.type].init(room.activity.config)
    scheduleBroadcast(room)
  })

  socket.on('activity:host', (action) => {
    if (!room?.activity || !isHost()) return
    const def = activities[room.activity.type]
    const next = def.hostReduce?.(room.activity.state, action, room.activity.config, Date.now())
    if (next && next !== room.activity.state) {
      room.activity.state = next
      scheduleBroadcast(room)
    }
  })

  socket.on('reactions:set', (on) => {
    if (!room || !isHost()) return
    room.reactions = on === true
    if (!room.reactions) { room.lastReaction.clear(); room.recentReactions = [] }
    scheduleBroadcast(room)
  })

  socket.on('reactions:replay', () => {
    if (!room?.reactions || !isHost()) return
    const now = Date.now()
    const rs = room.recentReactions.filter((r) => now - r.at < REACTION_BUFFER_MS).map((r) => ({ id: r.id, emoji: r.emoji, age: now - r.at }))
    if (rs.length) socket.emit('reaction:replay', rs)
  })

  socket.on('reaction:send', (emoji, cb) => {
    const conn = room?.conns.get(socket.id)
    if (!room?.reactions || !conn?.clientId || conn.host) return cb?.({ ok: false, error: 'Reactions are off' })
    if (typeof emoji !== 'string' || !(REACTION_EMOJIS as readonly string[]).includes(emoji)) return cb?.({ ok: false, error: 'Invalid reaction' })
    const now = Date.now()
    if (now - (room.lastReaction.get(conn.clientId) ?? 0) < REACTION_MIN_GAP_MS) return cb?.({ ok: false, error: 'Slow down' })
    room.lastReaction.set(conn.clientId, now)
    const id = room.reactionSeq++
    room.recentReactions = [...room.recentReactions.filter((r) => now - r.at < REACTION_BUFFER_MS), { id, emoji, at: now }].slice(-REACTION_BUFFER_MAX)
    for (const [sid, c] of room.conns) if (c.host) io.sockets.sockets.get(sid)?.emit('reaction', { id, emoji })
    cb?.({ ok: true })
  })

  socket.on('activity:act', (action, cb) => {
    const conn = room?.conns.get(socket.id)
    if (!room?.activity || !conn?.clientId || conn.host) return
    if (room.closed) return cb?.({ ok: false, error: 'Voting is closed.' })
    const def = activities[room.activity.type]
    // Deliberately vague: never reveal which word matched, or the list.
    if (def.texts?.(action).some(isBad)) return cb?.({ ok: false, error: 'Please keep it friendly — that message wasn’t sent. Try different wording.' })
    const next = def.reduce(room.activity.state, action, conn.clientId, room.activity.config, Date.now())
    if (next !== room.activity.state) {
      room.activity.state = next
      scheduleBroadcast(room)
    }
    cb?.({ ok: true })
  })

  socket.on('disconnect', leave)
})

const port = Number(process.env.PORT ?? 3000)
http.listen(port, () => log(`listening on :${port}`))
