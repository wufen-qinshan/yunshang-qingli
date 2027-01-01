import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'
import { randomUUID } from 'node:crypto'
import { WebSocket } from 'ws'

const base = 'http://127.0.0.1:8820'
const mail = 'http://127.0.0.1:8025/api/v1/'
const address = () => randomUUID() + '@example.test'
const password = randomUUID()
const trip = { origin: 'p29', destination: 'p22' }

async function request(path, body, cookie = '', expected = body ? 201 : 200, origin = base) {
  const res = await fetch(base + '/api/' + path, {
    headers: { origin, cookie, 'Content-Type': 'application/json' },
    ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(8000),
  })
  assert.equal(res.status, expected, path + ' returned ' + res.status)
  const data = await res.json()
  const header = res.headers.get('set-cookie') || ''
  if (data.email && ['register', 'login'].includes(path)) {
    assert.match(header, /HttpOnly/)
    assert.match(header, /SameSite=Strict/)
  }
  return { data, cookie: header.split(';')[0] }
}

async function until(check, label) {
  for (let i = 0; i < 100; i++) {
    const result = await check()
    if (result) return result
    await delay(50)
  }
  throw Error('Timed out waiting for ' + label)
}
function connect(cookie, room = 'campus') {
  const ws = new WebSocket(base.replace('http', 'ws') + '/api/live?room=' + room, {
    origin: base,
    headers: { cookie },
  })
  const messages = []
  let closed = 0
  ws.on('message', (raw) => messages.push(JSON.parse(raw)))
  ws.on('close', (code) => {
    closed = code
  })
  return {
    send: (event) => ws.send(JSON.stringify(event)),
    messages,
    get: (type, check = () => true) => until(() => messages.find((m) => m.type === type && check(m)), type),
    closed: (code) => until(() => closed === code, 'close ' + code),
  }
}

async function demo() {
  const health = (await request('health')).data
  assert.deepEqual(health, { ok: true, network: { places: 34, edges: 238 } })
  assert.equal((await request('me')).data.verification, false)
  const spec = await (await fetch(base + '/docs-json')).json()
  assert.ok(spec.paths['/api/login'].post && spec.paths['/api/route'].get)
  assert.equal(spec.components.securitySchemes.cookie.name, 'campus_session')
  for (const path of [
    '/docs',
    '/',
    '/landing.js',
    '/landing.css',
    '/campus.html',
    '/visit.html',
    '/scene.html',
    '/workspace.js',
    '/workspace.css',
  ]) {
    const r = await fetch(base + path)
    assert.equal(r.status, 200, path)
    await r.body.cancel()
  }
  for (const path of ['/api/main.ts', '/package.json', '/server/web-files.json', '/.env']) {
    assert.equal((await fetch(base + path)).status, 404)
  }
  const route = (await request('route?from=p29&to=p22')).data
  assert.equal(Math.round(route.meters), 406)
  assert.equal(route.minutes, 6)
  assert.deepEqual((await request('route?from=p29&to=p22')).data, route)
  await request('route?from=p29&to=p99', null, '', 400)
  await request('save', trip, '', 401)
  await request('save', trip, '', 403, 'https://example.test')
  await connect('').closed(4001)
  const a = await request('register', { email: address(), name: '甲', password })
  const b = await request('register', { email: address(), name: '乙', password })
  const c = await request('register', { email: address(), name: '丙', password })
  await request('save', trip, a.cookie)
  assert.deepEqual((await request('save', trip, a.cookie)).data.saved, [trip])
  assert.deepEqual((await request('me', null, b.cookie)).data.user.saved, [])
  const x = connect(a.cookie),
    y = connect(b.cookie),
    z = connect(c.cookie, 'elsewhere')
  await Promise.all([x, y, z].map((peer) => peer.get('hello')))
  await connect(a.cookie).closed(4009)
  for (const peer of [x, y, z]) peer.send({ type: 'move', at: ['yard', 1, 0, 2, 0, false] })
  await x.get('peers', (m) => m.total === 2 && m.people.length === 1 && m.people[0].id === b.data.id)
  await z.get('peers', (m) => m.zone === 'yard' && m.total === 1 && !m.people.length)
  x.send({ type: 'gesture', name: 'wave' })
  await y.get('gesture', (m) => m.id === a.data.id)
  const say = { type: 'say', text: '南门见', scope: 'nearby', nonce: randomUUID().replaceAll('-', '') }
  x.send(say)
  await y.get('say', (m) => m.text === say.text && m.id === a.data.id)
  await delay(1100)
  x.send(say)
  await delay(250)
  assert.equal(y.messages.filter((m) => m.type === 'say').length, 1)
  assert.ok(!z.messages.some((m) => ['say', 'gesture'].includes(m.type)))
  x.send({ type: 'away' })
  await y.get(
    'peers',
    (m) =>
      m.zone === 'yard' &&
      m.total === 2 &&
      !m.people.length &&
      y.messages.indexOf(m) > y.messages.findIndex((row) => row.type === 'say'),
  )
  await request('logout', {}, a.cookie)
  await x.closed(4001)
  assert.equal((await request('me', null, a.cookie)).data.user, null)
  const again = await request('login', { email: a.data.email, password })
  assert.deepEqual(again.data.saved, [trip])
  assert.deepEqual((await request('remove', trip, again.cookie)).data.saved, [])
  for (const account of [again, b, c]) {
    await request('erase', { password, confirm: true }, account.cookie)
    assert.equal((await request('me', null, account.cookie)).data.user, null)
  }
  await Promise.all([y.closed(4001), z.closed(4001)])
  console.log('PASS API, Swagger, cookies, route, favorites, WebSocket scope, replay, logout and deletion')
}

async function mailbox() {
  assert.equal((await request('me')).data.verification, true)
  const email = address(),
    used = new Set()
  async function code(purpose) {
    await request('code', { email, purpose })
    const msg = await until(async () => {
      const list = await (await fetch(mail + 'messages')).json()
      return list.messages.find((m) => !used.has(m.ID) && m.To.some((t) => t.Address === email))
    }, 'local mailbox delivery')
    used.add(msg.ID)
    const detail = await (await fetch(mail + 'message/' + msg.ID)).json()
    return detail.Text.match(/\d{6}/)[0]
  }
  const first = await request('register', { email, name: '测试', password, code: await code('register') })
  const socket = connect(first.cookie)
  await socket.get('hello')
  const change = { email, password: randomUUID(), code: await code('reset') }
  await request('reset', change)
  await socket.closed(4001)
  assert.equal((await request('me', null, first.cookie)).data.user, null)
  await request('reset', change, '', 400)
  await request('login', { email, password }, '', 401)
  const next = await request('login', { email, password: change.password })
  await request('erase', { password: change.password, confirm: true }, next.cookie)
  await request('login', { email, password }, '', 429)
  console.log(
    'PASS Mailpit verification, password reset, session revocation, code consumption and email rate limit',
  )
}
if (process.argv.includes('--mail')) await mailbox()
else await demo()
