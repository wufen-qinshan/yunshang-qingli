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

// The vehicle pause menu and its T shortcut still call the legacy companions button.
const companions = document.createElement('button')
companions.id = 'companions'
companions.textContent = badge.textContent
companions.hidden = true
companions.onclick = () => badge.click()
document.body.appendChild(companions)
document.addEventListener(
  'click',
  (event) => {
    const link = event.target instanceof Element ? event.target.closest('a') : null
    if (!link || link.origin !== location.origin || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (link.pathname === '/game.html') {
      event.preventDefault()
      parent.postMessage({ channel: 'open-games' }, location.origin)
    } else if (link.pathname === '/explore.html') {
      link.pathname = '/scene.html'
    }
  },
  true,
)
window.addEventListener(
  'game-ready',
  () => {
    const roomLabel = document.querySelector('#go-liveBadge span')
    if (roomLabel) roomLabel.textContent = '同行房间'
    const tool = new URLSearchParams(location.search).get('tool')
    if (tool === 'closet' || tool === 'directory') {
      const button = document.createElement('button')
      button.hidden = true
      button.dataset.portal = tool
      document.body.append(button)
      button.click()
      button.remove()
    }
  },
  { once: true },
)
