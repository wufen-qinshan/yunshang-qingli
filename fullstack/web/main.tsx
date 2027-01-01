import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Account } from './Account'
import { api, useRoom } from './client'
import type { Profile, Route, Trip } from '../contracts'
import places from '../../places.json'
import './workspace.css'
import { Games, Explore, initialPlay, initialGame, gameFor } from './Games'

const place = (id: string) => places.find((p) => p.id === id)?.name || id
const options = places.map((p) => (
  <option key={p.id} value={p.id}>
    {p.name}
  </option>
))
const tabs = ['路线', '探索', '同行', '账号'] as const
const scenes = {
  漫游: '/scene.html?place=p29',
  中轴: '/scene.html?place=p29&arrival=1&stroll=1&time=day&season=green',
  俯瞰: '/map.html?place=p29',
}
type Mode = keyof typeof scenes | '游戏'
type Tab = (typeof tabs)[number]
type Me = { verification: boolean; user: Profile | null }

function Chat({
  live,
  login,
  user,
}: {
  live: ReturnType<typeof useRoom>
  login: () => void
  user: Profile | null
}) {
  const [id, setId] = useState(live.room || 'campus')
  const [scope, setScope] = useState<'room' | 'nearby'>('room')
  const [draft, setDraft] = useState('')
  const log = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [live.lines])
  return (
    <section>
      <h2>{live.room ? '# ' + live.room : '和同学一起逛'}</h2>
      <p role="status">
        {live.status}
        {live.online && ' · ' + live.total + ' 人在线 · 附近 ' + live.near + ' 人'}
      </p>
      {!live.room ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            live.join(id)
          }}
        >
          <p>输入相同房间号就能聊天。进入漫游或中轴后，可以看见同一区域内 45 米以内的同学。</p>
          {user ? (
            <>
              <label>
                房间号
                <input
                  value={id}
                  onChange={(e) => setId(e.target.value)}
                  required
                  pattern="[a-z0-9_\-]{1,24}"
                  maxLength={24}
                  title="小写英文字母、数字、横线或下划线"
                />
              </label>
              <button className="primary">加入房间</button>
            </>
          ) : (
            <button type="button" className="primary" onClick={login}>
              登录后加入
            </button>
          )}
          <p className="muted">知道房间号的账号均可加入。位置来自三维模型，聊天记录只在本次连接中显示。</p>
        </form>
      ) : (
        <>
          <div className="log" ref={log} role="log" aria-label="房间消息">
            {!live.lines.length && <p className="muted">还没有消息。可以约在正南门见面。</p>}
            {live.lines.map((m) => (
              <p key={m.id + ':' + m.nonce}>
                <small>
                  {m.name} · {m.scope === 'room' ? '全房间' : '附近'}
                </small>
                {m.text}
              </p>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (draft.trim() && live.say(draft.trim(), scope)) setDraft('')
            }}
          >
            <label>
              发送给
              <select value={scope} onChange={(e) => setScope(e.target.value as typeof scope)}>
                <option value="room">全房间</option>
                <option value="nearby">附近 45 米</option>
              </select>
            </label>
            <div className="inline">
              <input
                aria-label="消息"
                maxLength={80}
                placeholder="说点什么…"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
              <button disabled={!live.online || !draft.trim()}>发送</button>
            </div>
            <p role="alert">{live.error}</p>
          </form>
          <button onClick={() => live.join('')}>离开房间</button>
        </>
      )}
    </section>
  )
}

function Campus() {
  const [tab, setTab] = useState<Tab>('路线')
  const [expanded, setExpanded] = useState(!initialGame && !matchMedia('(max-width: 760px)').matches)
  const [lobby, setLobby] = useState(initialPlay === 'lobby')
  const [src, setSrc] = useState(initialGame?.url || scenes.漫游)
  const [mode, setMode] = useState<Mode>(initialGame && initialGame.id !== 'walk' ? '游戏' : '漫游')
  const [me, setMe] = useState<Me | null>(null)
  const [sessionError, setSessionError] = useState('')
  const [retry, setRetry] = useState(0)
  const [trip, setTrip] = useState<Trip>({ origin: 'p29', destination: 'p22' })
  const [route, setRoute] = useState<Route | null>(null)
  const [problem, setProblem] = useState('')
  const [saving, setSaving] = useState(false)
  const user = me?.user || null
  const show = (t: Tab) => {
    setTab(t)
    setExpanded(true)
  }
  const live = useRoom(
    () => show('同行'),
    () => {
      setMe((old) => old && { ...old, user: null })
      show('账号')
    },
  )
  useEffect(() => {
    function fromScene(e: MessageEvent) {
      if (e.origin !== location.origin || e.source !== live.scene.current?.contentWindow) return
      if (e.data?.channel === 'open-games') setLobby(true)
    }
    window.addEventListener('message', fromScene)
    return () => window.removeEventListener('message', fromScene)
  }, [])
  const setUser = (next: Profile | null) => {
    if (user?.id !== next?.id) live.join('')
    setMe((old) => old && { ...old, user: next })
  }
  useEffect(() => {
    const abort = new AbortController()
    setSessionError('')
    api<Me>('me', undefined, abort.signal)
      .then(setMe)
      .catch((e) => {
        if (!abort.signal.aborted) setSessionError(e.message)
      })
    return () => abort.abort()
  }, [retry])
  useEffect(() => {
    if (expanded && tab === '同行' && live.unread) live.setUnread(0)
  }, [expanded, tab, live.unread])
  const { origin, destination } = trip
  const saved = user?.saved.some((t) => t.origin === origin && t.destination === destination)
  const current = route?.origin === origin && route.destination === destination ? route : null
  useEffect(() => {
    const abort = new AbortController()
    setRoute(null)
    setProblem('')
    if (origin === destination) {
      setProblem('请选择两个不同的地点')
      return
    }
    api<Route>('route?from=' + origin + '&to=' + destination, undefined, abort.signal)
      .then(setRoute)
      .catch((e) => {
        if (!abort.signal.aborted) setProblem(e.message)
      })
    return () => abort.abort()
  }, [origin, destination, retry])
  async function favorite() {
    if (!user) return show('账号')
    setSaving(true)
    setProblem('')
    try {
      setUser(await api<Profile>(saved ? 'remove' : 'save', trip))
    } catch (e) {
      setProblem((e as Error).message)
    } finally {
      setSaving(false)
    }
  }
  function navigate(next: Mode, url: string) {
    setLobby(false)
    const game = gameFor(new URL(url, location.origin).search)
    history.replaceState(null, '', game ? '/?play=' + game.id : '/')
    setMode(next)
    if (src === url && live.scene.current) live.scene.current.src = url
    else setSrc(url)
    if (next === '游戏' || matchMedia('(max-width: 760px)').matches) setExpanded(false)
  }
  return (
    <main className={expanded ? 'expanded' : ''}>
      <header>
        <a className="brand" href="/visit.html" title="打开访客站">
          <svg width="37" height="32" viewBox="0 0 42 32" fill="none" aria-hidden="true">
            <path d="M1 26 15 4l8 13-5 8-4-7-5 8Z" fill="#abe1d8" />
            <path d="m19 27 12-20 10 20H32l-2-6-4 6Z" fill="#fff" />
            <path d="m21 4 4 6 3-6Z" fill="#ffb569" />
          </svg>
          云上青理
        </a>
        <nav aria-label="场景">
          {(Object.keys(scenes) as (keyof typeof scenes)[]).map((name) => (
            <button key={name} aria-pressed={name === mode} onClick={() => navigate(name, scenes[name])}>
              {name}
            </button>
          ))}
          <button
            className="game-launch"
            aria-haspopup="dialog"
            aria-pressed={mode === '游戏'}
            onClick={() => setLobby(true)}
          >
            <svg
              aria-hidden="true"
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            >
              <path d="M9 6h6q5-1 6 5l1 6q-1 5-5 1l-2-2H9l-2 2q-4 4-5-1l1-6q1-6 6-5Z" />
              <path d="M6 11h4m-2-2v4m7-1h.2m2-2h.2" />
            </svg>
            游戏
          </button>
        </nav>
        <button
          className="toggle"
          aria-expanded={expanded}
          aria-controls="panel"
          onClick={() => {
            if (expanded) live.scene.current?.contentWindow?.focus()
            setExpanded(!expanded)
          }}
        >
          {expanded ? '收起' : '导览'}
          {!expanded && live.unread > 0 && ' · ' + live.unread}
        </button>
      </header>
      <aside id="panel" hidden={!expanded}>
        <nav aria-label="导览">
          {tabs.map((t) => (
            <button key={t} aria-pressed={tab === t} onClick={() => show(t)}>
              {t}
              {t === '同行' && live.unread > 0 ? ' · ' + live.unread : ''}
            </button>
          ))}
        </nav>
        <div className="body" key={tab}>
          {tab === '探索' && (
            <Explore visit={(url) => navigate(url.startsWith('/map.html') ? '俯瞰' : '漫游', url)} />
          )}
          {tab === '路线' && (
            <section>
              <div className="hero">
                <small>青海理工学院</small>
                <h1>步行导览</h1>
              </div>
              <div className="places">
                <label>
                  起
                  <select
                    aria-label="起点"
                    value={origin}
                    onChange={(e) => setTrip({ ...trip, origin: e.target.value })}
                  >
                    {options}
                  </select>
                </label>
                <label>
                  终
                  <select
                    aria-label="终点"
                    value={destination}
                    onChange={(e) => setTrip({ ...trip, destination: e.target.value })}
                  >
                    {options}
                  </select>
                </label>
                <button
                  aria-label="交换起终点"
                  onClick={() => setTrip({ origin: destination, destination: origin })}
                >
                  ⇅
                </button>
              </div>
              {problem && (
                <p role="alert">
                  {problem}{' '}
                  {origin !== destination && !current && (
                    <button onClick={() => setRetry(retry + 1)}>重试</button>
                  )}
                </p>
              )}
              {current ? (
                <>
                  <div className="apart stats" aria-live="polite">
                    <div>
                      <b>{Math.round(current.meters)}</b> 米 <b>{current.minutes}</b> 分钟
                    </div>
                    <button disabled={!me || saving} aria-pressed={!!saved} onClick={favorite}>
                      {saved ? '★ 已收藏' : '☆ 收藏'}
                    </button>
                  </div>
                  <button
                    className="primary"
                    onClick={() => navigate('漫游', '/scene.html?from=' + origin + '&to=' + destination)}
                  >
                    在三维中出发　→
                  </button>
                  <ol>
                    {current.steps.map((s, i) => (
                      <li key={i}>
                        {s.road}
                        <small>{Math.round(s.meters)} 米</small>
                      </li>
                    ))}
                  </ol>
                  <p className="muted">按模型路网估算，步速 75 米 / 分钟。</p>
                </>
              ) : (
                !problem && <p role="status">正在查询路线…</p>
              )}
            </section>
          )}
          {tab === '同行' && <Chat live={live} user={user} login={() => show('账号')} />}
          {tab === '账号' &&
            (!me ? (
              <p>
                {sessionError || '正在读取账号…'}
                {sessionError && <button onClick={() => setRetry(retry + 1)}>重试</button>}
              </p>
            ) : (
              <Account
                user={user}
                verification={me.verification}
                setUser={setUser}
                view={(t) => {
                  setTrip(t)
                  show('路线')
                }}
                place={place}
              />
            ))}
        </div>
        <footer>
          <a href="/visit.html" target="_blank" rel="noopener">
            原版首页 ↗
          </a>
          <a href="/docs" target="_blank" rel="noopener">
            接口文档 ↗
          </a>
        </footer>
      </aside>
      {lobby && (
        <Games
          close={() => {
            setLobby(false)
            if (location.search === '?play=lobby') history.replaceState(null, '', '/')
            live.scene.current?.contentWindow?.focus()
          }}
          launch={(game) => {
            navigate(game.id === 'walk' ? '漫游' : '游戏', game.url)
            setExpanded(false)
          }}
        />
      )}
      <iframe
        ref={live.scene}
        title="三维校园"
        src={src}
        allowFullScreen
        onLoad={(e) => {
          const frame = e.currentTarget.contentWindow
          if (!frame) return
          try {
            const { pathname, search } = frame.location
            if (pathname === '/explore.html' && !frame.document.querySelector('script[src="scene.js"]'))
              frame.location.replace('/scene.html' + search)
            if (pathname === '/map.html') setMode('俯瞰')
            if (pathname === '/scene.html' || frame.document.querySelector('script[src="scene.js"]')) {
              const game = gameFor(search)
              if (game) history.replaceState(null, '', '/?play=' + game.id)
              else if (!lobby && location.search.startsWith('?play=')) history.replaceState(null, '', '/')
              setMode(game ? '游戏' : search.includes('stroll=1') ? '中轴' : '漫游')
              if (game) frame.focus()
            }
          } catch {
            /* External resources cannot access the campus bridge. */
          }
        }}
      />
    </main>
  )
}

if (window === window.top) createRoot(document.getElementById('campus')!).render(<Campus />)
else location.replace('/visit.html')
