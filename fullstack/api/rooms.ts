import { Injectable, OnModuleDestroy } from '@nestjs/common'
import type { Server, IncomingMessage } from 'node:http'
import { WebSocket, WebSocketServer } from 'ws'
import type { Incoming, Pose } from '../contracts'
import { Accounts, Session } from './accounts'
import { origin, Storage } from './storage'

type Client = {
  ws: WebSocket
  user: Session
  room: string
  cookie: string
  at?: Pose
  moved: number
  alive: boolean
  snapshot: string
  lastChat: number
  lastGesture: number
}
const bounded = (x: unknown, max: number): x is number =>
  typeof x === 'number' && Number.isFinite(x) && Math.abs(x) <= max
const option = (x: unknown, n: number) => Number.isInteger(x) && bounded(x, n) && x >= 0

export function position(at: unknown): at is Pose {
  if (!Array.isArray(at) || ![6, 8, 10].includes(at.length)) return false
  const [zone, x, y, z, yaw, seat, ride, lift, paint, model] = at
  const yard = zone === 'yard',
    limit = yard ? 750 : 10
  if (
    typeof zone !== 'string' ||
    !/^[a-zA-Z0-9:-]{1,45}$/.test(zone) ||
    typeof seat !== 'boolean' ||
    !bounded(x, limit) ||
    !bounded(z, limit) ||
    !bounded(y, 30) ||
    !bounded(yaw, 7)
  )
    return false
  if (at.length === 6) return true
  if (!yard || seat || !option(ride, 3) || !bounded(lift, 0.8) || lift < 0 || (ride && lift)) return false
  return ride === 3 ? at.length === 10 && option(paint, 4) && option(model, 5) : at.length === 8
}

export function nearby(a?: Pose, b?: Pose) {
  return !!a && !!b && a[0] === b[0] && Math.hypot(a[1] - b[1], a[3] - b[3]) <= 45
}

@Injectable()
export class Rooms implements OnModuleDestroy {
  private readonly clients = new Map<number, Client>()
  private readonly timers: NodeJS.Timeout[] = []
  private sockets?: WebSocketServer

  constructor(
    private accounts: Accounts,
    private storage: Storage,
  ) {}

  bind(server: Server) {
    this.sockets = new WebSocketServer({
      server,
      path: '/api/live',
      maxPayload: 4096,
      perMessageDeflate: false,
      verifyClient: ({ req }: { req: IncomingMessage }) =>
        req.headers.origin === origin && req.headers.host === new URL(origin).host,
    })
    this.sockets.on('connection', (ws, req) => {
      ws.on('error', () => ws.terminate())
      void this.join(ws, req).catch(() => ws.close(4001, 'Login required'))
    })
    this.accounts.events.on('revoked', (id: number, jti?: string) => {
      const p = this.clients.get(id)
      if (p && (!jti || p.user.jti === jti)) this.drop(p, 4001)
    })
    this.timers.push(setInterval(() => this.broadcast(), 125))
    this.timers.push(
      setInterval(() => {
        for (const p of this.clients.values()) {
          if (!p.alive) {
            p.ws.terminate()
            continue
          }
          p.alive = false
          p.ws.ping()
          void this.accounts.session(p.cookie).catch(() => this.drop(p, 4001))
        }
      }, 10000),
    )
  }

  private drop(p: Client, code: number) {
    if (this.clients.get(p.user.id) !== p) return
    this.clients.delete(p.user.id)
    p.ws.close(code)
  }

  private async join(ws: WebSocket, req: IncomingMessage) {
    const room = new URL(req.url!, origin).searchParams.get('room') || ''
    if (!/^[a-z0-9_-]{1,24}$/.test(room)) return ws.close(4000, 'Invalid room')
    const cookie = req.headers.cookie || ''
    const user = await this.accounts.session(cookie)
    if (ws.readyState !== WebSocket.OPEN) return
    if (this.clients.has(user.id)) return ws.close(4009, 'One connection per account')
    if (this.clients.size >= 120 || [...this.clients.values()].filter((p) => p.room === room).length >= 30) {
      return ws.close(4013, 'Room full')
    }
    const p: Client = {
      ws,
      cookie,
      user,
      room,
      moved: 0,
      alive: true,
      snapshot: '',
      lastChat: 0,
      lastGesture: 0,
    }
    this.clients.set(user.id, p)
    ws.on('pong', () => {
      p.alive = true
    })
    ws.on('close', () => this.drop(p, 1000))
    ws.on('message', (raw, binary) => {
      if (binary) return this.drop(p, 1003)
      void this.receive(p, raw.toString()).catch(() =>
        this.send(p, { type: 'error', text: '消息无效或服务暂不可用' }),
      )
    })
    this.send(p, { type: 'hello', id: user.id, room })
  }

  private send(p: Client, data: Incoming) {
    if (p.ws.readyState !== WebSocket.OPEN) return
    if (p.ws.bufferedAmount > 128 * 1024) return this.drop(p, 1013)
    p.ws.send(JSON.stringify(data))
  }

  private async receive(p: Client, raw: string) {
    if (this.clients.get(p.user.id) !== p) return
    const msg = JSON.parse(raw),
      now = Date.now()
    const { id, name } = p.user
    if (msg.type === 'away') {
      p.at = undefined
      p.snapshot = ''
      return
    }
    if (msg.type === 'move' && position(msg.at)) {
      if (now - p.moved >= 50) {
        p.at = msg.at
        p.moved = now
      }
      return
    }
    if (
      msg.type === 'gesture' &&
      typeof msg.name === 'string' &&
      ['wave', 'cheer', 'open', 'bow'].includes(msg.name)
    ) {
      if (now - p.lastGesture < 800) return
      p.lastGesture = now
      for (const q of this.clients.values()) {
        if (p !== q && p.room === q.room && nearby(p.at, q.at))
          this.send(q, { type: 'gesture', name: msg.name, id })
      }
      return
    }
    const { scope, nonce } = msg
    if (
      msg.type !== 'say' ||
      typeof msg.text !== 'string' ||
      !msg.text.trim() ||
      msg.text.length > 80 ||
      !['room', 'nearby'].includes(scope) ||
      typeof nonce !== 'string' ||
      !/^[a-f0-9]{32}$/.test(nonce)
    ) {
      return this.send(p, { type: 'error', text: '消息格式错误' })
    }
    if (scope === 'nearby' && !p.at) return this.send(p, { type: 'error', text: '请等待角色进入场景' })
    if (now - p.lastChat < 1000) return this.send(p, { type: 'error', text: '请稍后再发送' })
    p.lastChat = now
    const accepted = await this.storage.cache.set('sent:' + id + ':' + p.room + ':' + nonce, '1', {
      EX: 120,
      NX: true,
    })
    if (!accepted || this.clients.get(id) !== p) return
    for (const q of this.clients.values()) {
      if (p.room === q.room && (scope === 'room' || nearby(p.at, q.at))) {
        this.send(q, { type: 'say', scope, nonce, id, name, text: msg.text.trim() })
      }
    }
  }

  private broadcast() {
    const now = Date.now()
    for (const p of this.clients.values()) if (now - p.moved > 12000) p.at = undefined
    for (const p of this.clients.values()) {
      const people = []
      let total = 0
      for (const q of this.clients.values()) {
        if (q.room !== p.room) continue
        total++
        if (q !== p && q.at && nearby(p.at, q.at)) people.push({ id: q.user.id, name: q.user.name, at: q.at })
      }
      const update: Incoming = { type: 'peers', zone: p.at?.[0] || '', total, people }
      const snapshot = JSON.stringify(update)
      if (snapshot !== p.snapshot) {
        p.snapshot = snapshot
        this.send(p, update)
      }
    }
  }

  onModuleDestroy() {
    for (const timer of this.timers) clearInterval(timer)
    for (const client of this.sockets?.clients || []) client.terminate()
    this.sockets?.close()
  }
}
