import {
  BadRequestException,
  ConflictException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { createHash, randomBytes, randomInt, randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import { EventEmitter } from 'node:events'
import { parseCookie } from 'cookie'
import { createTransport } from 'nodemailer'
import type { RowDataPacket, ResultSetHeader } from 'mysql2'
import type { Response } from 'express'
import { Storage, origin, demo } from './storage'
import type { Profile, Trip } from '../contracts'

type Account = RowDataPacket &
  Omit<Profile, 'saved'> & {
    password_hash: string
    salt: string
    revision: number
  }
export type Session = { id: number; name: string; email: string; revision: number; jti: string }
const cookie = 'campus_session'
const ttl = 7200
const hash = (value: string) => createHash('sha256').update(value).digest('hex')
const derive = (password: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 32, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }, (err, key) =>
      err ? reject(err) : resolve(key),
    )
  })
export const loginRequired = () => new UnauthorizedException('请先登录或重新登录')

@Injectable()
export class Accounts {
  readonly events = new EventEmitter()
  readonly mailEnabled = !!process.env.CAMPUS_SMTP_URL
  private readonly jwt: JwtService

  constructor(private store: Storage) {
    const key = process.env.CAMPUS_JWT_SECRET || (demo ? randomBytes(48).toString('hex') : '')
    if (key.length < 32 || (!demo && (!origin.startsWith('https://') || !this.mailEnabled))) {
      throw new Error('Non-demo service requires HTTPS, SMTP and a strong JWT secret')
    }
    this.jwt = new JwtService({
      secret: key,
      signOptions: { algorithm: 'HS256', issuer: 'qingli', audience: origin, expiresIn: ttl },
      verifyOptions: { algorithms: ['HS256'], issuer: 'qingli', audience: origin },
    })
  }

  async find(email: string) {
    const [rows] = await this.store.db.execute<Account[]>('SELECT * FROM accounts WHERE email=?', [email])
    return rows[0]
  }

  async session(header = ''): Promise<Session> {
    const token = parseCookie(header)[cookie]
    if (!token) throw loginRequired()
    let claims: { sub: string; jti: string; rev: number }
    try {
      claims = this.jwt.verify(token)
    } catch {
      throw loginRequired()
    }
    if ((await this.store.cache.get('session:' + claims.jti)) !== claims.sub) throw loginRequired()
    const [rows] = await this.store.db.execute<Account[]>(
      'SELECT id,email,name,revision FROM accounts WHERE id=? AND revision=?',
      [claims.sub, claims.rev],
    )
    if (!rows.length) throw loginRequired()
    return { ...rows[0], jti: claims.jti }
  }

  async profile({ id, email, name }: Session): Promise<Profile> {
    const [rows] = await this.store.db.execute<(Trip & RowDataPacket)[]>(
      'SELECT origin,destination FROM favorites WHERE owner=? ORDER BY created_at DESC',
      [id],
    )
    return { id, email, name, saved: rows }
  }

  private async issue(user: Pick<Account, 'id' | 'name' | 'email' | 'revision'>, res: Response) {
    const jti = randomUUID(),
      sub = String(user.id)
    const token = this.jwt.sign({ sub, jti, rev: user.revision })
    await this.store.cache.set('session:' + jti, sub, { EX: ttl })
    res.cookie(cookie, token, {
      httpOnly: true,
      secure: origin.startsWith('https:'),
      sameSite: 'strict',
      maxAge: ttl * 1000,
      path: '/',
    })
    return this.profile({ id: user.id, name: user.name, email: user.email, revision: user.revision, jti })
  }

  async limit(ip: string, email: string, mail = false) {
    const action = mail ? 'mail' : 'password'
    await this.store.limit(action + ':ip:' + ip, mail ? 6 : 12)
    await this.store.limit(action + ':email:' + hash(email), mail ? 3 : 6)
  }

  private challenge(email: string, purpose: string) {
    return 'challenge:' + purpose + ':' + hash(email)
  }

  async send(email: string, purpose: 'register' | 'reset') {
    const smtp = process.env.CAMPUS_SMTP_URL
    if (!smtp) throw new ServiceUnavailableException('本机演示未配置邮件服务')
    const user = await this.find(email)
    if ((purpose === 'reset') !== !!user) return
    const code = String(randomInt(100000, 1000000))
    const key = this.challenge(email, purpose)
    const digest = hash(key + ':' + code + ':' + (user?.salt || 'new'))
    await this.store.cache.set(key, digest, { EX: 300 })
    try {
      await createTransport(smtp).sendMail({
        from: process.env.CAMPUS_SMTP_FROM || 'campus@example.test',
        to: email,
        subject: purpose === 'reset' ? '云上青理 · 重置密码' : '云上青理 · 注册',
        text: '验证码 ' + code + '，五分钟内有效。若非本人操作，请忽略本邮件。',
      })
    } catch {
      throw new ServiceUnavailableException('邮件暂时无法投递')
    }
  }

  private async consume(email: string, purpose: string, code: string | undefined, salt = 'new') {
    const key = this.challenge(email, purpose)
    const ok = await this.store.cache.eval(
      "if redis.call('GET',KEYS[1])==ARGV[1] then redis.call('DEL',KEYS[1]);return 1 end;return 0",
      { keys: [key], arguments: [hash(key + ':' + code + ':' + salt)] },
    )
    if (!ok) throw new BadRequestException('验证码错误或已失效')
  }

  async register(email: string, password: string, name: string, code: string | undefined, res: Response) {
    if (this.mailEnabled) await this.consume(email, 'register', code)
    if (!name.trim() || !password.trim()) throw new BadRequestException('昵称和密码不能为空')
    const salt = randomBytes(16).toString('hex')
    const verifier = await derive(password, salt)
    let result: ResultSetHeader
    try {
      ;[result] = await this.store.db.execute<ResultSetHeader>(
        'INSERT INTO accounts(email,name,salt,password_hash) VALUES(?,?,?,?)',
        [email, name.trim(), salt, verifier.toString('hex')],
      )
    } catch (error) {
      if ((error as { code: string }).code === 'ER_DUP_ENTRY') throw new ConflictException('该邮箱已注册')
      throw error
    }
    return this.issue({ id: result.insertId, name: name.trim(), email, revision: 1 }, res)
  }

  async login(email: string, password: string, res: Response) {
    const user = await this.find(email)
    const candidate = await derive(password, user?.salt || 'unregistered')
    if (!user || !timingSafeEqual(candidate, Buffer.from(user.password_hash, 'hex'))) {
      throw new UnauthorizedException('邮箱或密码错误')
    }
    return this.issue(user, res)
  }

  async logout(session: Session, res: Response) {
    await this.store.cache.del('session:' + session.jti)
    this.events.emit('revoked', session.id, session.jti)
    res.clearCookie(cookie, { path: '/' })
  }

  async reset(email: string, code: string, password: string) {
    if (!this.mailEnabled) throw new ServiceUnavailableException('未启用密码重置')
    if (!password.trim()) throw new BadRequestException('密码不能为空')
    const user = await this.find(email)
    await this.consume(email, 'reset', code, user?.salt)
    if (!user) throw loginRequired()
    const salt = randomBytes(16).toString('hex'),
      key = await derive(password, salt)
    const [result] = await this.store.db.execute<ResultSetHeader>(
      'UPDATE accounts SET password_hash=?,salt=?,revision=revision+1 WHERE id=? AND revision=?',
      [key.toString('hex'), salt, user.id, user.revision],
    )
    if (!result.affectedRows) throw loginRequired()
    this.events.emit('revoked', user.id)
  }

  async erase(session: Session, password: string, res: Response) {
    const user = await this.find(session.email)
    const candidate = await derive(password, user?.salt || 'unregistered')
    if (!user || !timingSafeEqual(candidate, Buffer.from(user.password_hash, 'hex')))
      throw new BadRequestException('当前密码错误')
    const [result] = await this.store.db.execute<ResultSetHeader>(
      'DELETE FROM accounts WHERE id=? AND revision=?',
      [session.id, session.revision],
    )
    if (!result.affectedRows) throw loginRequired()
    this.events.emit('revoked', session.id)
    res.clearCookie(cookie, { path: '/' })
  }
}
