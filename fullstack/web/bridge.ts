// The only UI adapter that knows the scene's rendering API.
import type { Incoming, Outgoing, Player } from '../contracts'
// @ts-expect-error The existing Three.js renderer is JavaScript.
import { crowd } from '../../peers.js'

const send = (event: Outgoing) => {
  if (window.parent === window) return false
  parent.postMessage({ channel: 'walk', event }, location.origin)
  return true
}
const world: {
  zone: string
  sync(players: Player[]): void
  clear(): void
  bubble(id: number, text: string): void
  gesture(id: number, name: string): void
} = crowd(send, () => {})
Object.assign(window, { campusLive: world })
// Discard the previous scene's location even if the next scene has the same spawn point.
window.addEventListener('pagehide', () => send({ type: 'away' }))
send({ type: 'away' })

window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.source !== parent || e.data?.channel !== 'campus') return
  const msg: Incoming | { type: 'clear' } = e.data.event
  if (msg.type === 'clear') world.clear()
  if (msg.type === 'peers') world.sync(msg.zone === world.zone ? msg.people : [])
  if (msg.type === 'say') world.bubble(msg.id, msg.text)
  if (msg.type === 'gesture') world.gesture(msg.id, msg.name)
})
const badge = document.createElement('button')
badge.id = 'liveBadge'
badge.textContent = '同行房间'
badge.onclick = () => parent.postMessage({ channel: 'open-room' }, location.origin)
document.body.appendChild(badge)
