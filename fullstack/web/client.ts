import { useEffect, useRef, useState } from 'react'
import type { Incoming, Outgoing } from '../contracts'

export async function api<T>(path: string, body?: object, signal?: AbortSignal): Promise<T> {
  const response = await fetch('/api/' + path, {
    signal,
    cache: 'no-store',
    ...(body
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      : {}),
  })
  if (response.status === 401 && path !== 'login') window.dispatchEvent(new Event('session-ended'))
  const data = await response.json()
  if (!response.ok) throw Error(typeof data.message === 'string' ? data.message : '请核对输入内容')
  return data
}

type Line = Extract<Incoming, { type: 'say' }>
export function useRoom(open: () => void, sessionEnded: () => void) {
  const scene = useRef<HTMLIFrameElement>(null)
  const socket = useRef<WebSocket | null>(null)
  const [room, setRoom] = useState('')
  const [status, setStatus] = useState('')
  const [online, setOnline] = useState(false)
  const [total, setTotal] = useState(0)
  const [near, setNear] = useState(0)
  const [lines, setLines] = useState<Line[]>([])
  const [error, setError] = useState('')
  const [unread, setUnread] = useState(0)
  const handlers = useRef({ open, sessionEnded })
  handlers.current = { open, sessionEnded }
  const relay = (event: Incoming | { type: 'clear' }) =>
    scene.current?.contentWindow?.postMessage({ channel: 'campus', event }, location.origin)
  const send = (event: Outgoing) => {
    if (socket.current?.readyState !== WebSocket.OPEN) return false
    socket.current.send(JSON.stringify(event))
    return true
  }
  useEffect(() => {
    function handle(e: MessageEvent) {
      if (e.origin !== location.origin || e.source !== scene.current?.contentWindow) return
      if (e.data?.channel === 'open-room') handlers.current.open()
      if (e.data?.channel === 'walk' && ['move', 'gesture', 'away'].includes(e.data.event?.type))
        send(e.data.event)
    }
    const expired = () => {
      setRoom('')
      handlers.current.sessionEnded()
    }
    window.addEventListener('session-ended', expired)
    window.addEventListener('message', handle)
    return () => {
      window.removeEventListener('session-ended', expired)
      window.removeEventListener('message', handle)
    }
  }, [])
  useEffect(() => {
    setOnline(false)
    setLines([])
    setTotal(0)
    setNear(0)
    setUnread(0)
    setError('')
    if (!room) return
    let disposed = false,
      retry = 0,
      timer: number | undefined
    const connect = () => {
      setStatus(retry ? '正在重新连接…' : '正在加入房间…')
      const ws = new WebSocket(
        (location.protocol === 'https:' ? 'wss://' : 'ws://') +
          location.host +
          '/api/live?room=' +
          encodeURIComponent(room),
      )
      socket.current = ws
      ws.onmessage = (e) => {
        if (disposed || ws !== socket.current) return
        const msg: Incoming = JSON.parse(e.data)
        if (msg.type === 'hello') {
          retry = 0
          setStatus('已连接')
          setOnline(true)
          setTotal(1)
        }
        if (msg.type === 'peers') {
          setTotal(msg.total)
          setNear(msg.people.length)
        }
        if (msg.type === 'say') {
          setLines((prev) => [...prev.slice(-79), msg])
          setUnread((n) => n + 1)
        }
        if (msg.type === 'error') setError(msg.text)
        relay(msg)
      }
      ws.onclose = (e) => {
        if (disposed) return
        setOnline(false)
        setNear(0)
        setTotal(0)
        relay({ type: 'clear' })
        const reason: Record<number, string> = {
          4000: '房间号格式不正确',
          4001: '登录已失效',
          4009: '账号已在另一个窗口加入房间',
          4013: '房间已满',
        }
        if (reason[e.code]) {
          setStatus(reason[e.code])
          setRoom('')
          if (e.code === 4001) handlers.current.sessionEnded()
        } else {
          setStatus('连接中断，稍后重试')
          timer = window.setTimeout(connect, Math.min(15000, 1000 * 2 ** retry++))
        }
      }
    }
    connect()
    return () => {
      disposed = true
      clearTimeout(timer)
      socket.current?.close()
      socket.current = null
      relay({ type: 'clear' })
    }
  }, [room])
  return {
    scene,
    room,
    status,
    online,
    total,
    near,
    lines,
    error,
    unread,
    setUnread,
    join: (id: string) => {
      setStatus('')
      setRoom(id)
    },
    say: (text: string, scope: Line['scope']) => {
      setError('')
      return send({ type: 'say', text, scope, nonce: crypto.randomUUID().replaceAll('-', '') })
    },
  }
}
