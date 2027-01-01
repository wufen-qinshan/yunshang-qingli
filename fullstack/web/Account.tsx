import { useState, type FormEvent } from 'react'
import { api } from './client'
import type { Profile, Trip } from '../contracts'

type Props = {
  user: Profile | null
  verification: boolean
  setUser: (user: Profile | null) => void
  view: (trip: Trip) => void
  place: (id: string) => string
}
export function Account({ user, verification, setUser, view, place }: Props) {
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const switchTo = (next: typeof mode) => {
    setMode(next)
    setMessage('')
    setPassword('')
    setCode('')
  }
  async function run(task: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setMessage('')
    try {
      await task()
    } catch (e) {
      setMessage((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    void run(async () => {
      if (mode === 'reset') {
        await api('reset', { email, password, code })
        switchTo('login')
        setMessage('密码已重置，请重新登录')
      } else {
        const profile = await api<Profile>(mode, {
          email,
          password,
          ...(mode === 'register' ? { name, ...(verification ? { code } : {}) } : {}),
        })
        setPassword('')
        setCode('')
        setUser(profile)
      }
    })
  }
  return (
    <section className="account">
      <h2>
        {user ? user.name : { login: '登录校园账号', register: '创建校园账号', reset: '重置密码' }[mode]}
      </h2>
      <p role="status">{message}</p>
      {!user ? (
        <form onSubmit={submit}>
          <fieldset disabled={busy}>
            {mode === 'register' && (
              <label>
                昵称
                <input
                  name="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  maxLength={24}
                />
              </label>
            )}
            <label>
              邮箱
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                maxLength={254}
              />
            </label>
            <label>
              {mode === 'reset' ? '新密码' : '密码'}
              <input
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                placeholder="至少 10 个字符"
                minLength={10}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            {mode !== 'login' && verification && (
              <label>
                邮箱验证码
                <span className="inline">
                  <input
                    required
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                  />
                  <button
                    type="button"
                    disabled={!email}
                    onClick={() =>
                      run(async () => {
                        await api('code', { email, purpose: mode })
                        setMessage('请查收邮箱，验证码 5 分钟内有效')
                      })
                    }
                  >
                    获取验证码
                  </button>
                </span>
              </label>
            )}
            <button className="primary">
              {mode === 'login' ? '登录' : mode === 'register' ? '注册并登录' : '确认重置'}
            </button>
            <div className="apart">
              <button type="button" onClick={() => switchTo(mode === 'login' ? 'register' : 'login')}>
                {mode === 'login' ? '注册账号' : '返回登录'}
              </button>
              {mode === 'login' && verification && (
                <button type="button" onClick={() => switchTo('reset')}>
                  忘记密码
                </button>
              )}
            </div>
          </fieldset>
          <p className="muted">
            {verification
              ? '请使用独立密码。该账号与学校统一认证分开。'
              : '本机演示未启用邮件验证和密码找回。请用虚构邮箱和独立密码。'}
          </p>
        </form>
      ) : (
        <>
          <div className="apart">
            <small>{user.email}</small>
            <button
              onClick={() =>
                run(async () => {
                  await api('logout', {})
                  switchTo('login')
                  setUser(null)
                })
              }
            >
              退出登录
            </button>
          </div>
          <h3>我的路线</h3>
          {!user.saved.length && <p className="muted">在路线页选择起终点，点星标即可收藏。</p>}
          {user.saved.map((t) => (
            <div className="apart save" key={t.origin + t.destination}>
              <button onClick={() => view(t)}>
                {place(t.origin)} → {place(t.destination)}
              </button>
              <button onClick={() => run(async () => setUser(await api<Profile>('remove', t)))}>移除</button>
            </div>
          ))}
          <details>
            <summary>注销账号</summary>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void run(async () => {
                  await api('erase', { password, confirm: true })
                  switchTo('login')
                  setUser(null)
                  setMessage('账号及收藏已删除')
                })
              }}
            >
              <label>
                当前密码
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <label className="check">
                <input type="checkbox" required />
                确认永久删除账号与全部收藏
              </label>
              <button disabled={busy} className="danger">
                永久注销
              </button>
            </form>
          </details>
        </>
      )}
    </section>
  )
}
