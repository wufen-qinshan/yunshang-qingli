import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  Res,
  ServiceUnavailableException,
} from '@nestjs/common'
import { ApiCookieAuth, ApiOperation, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger'
import { Equals, IsEmail, IsIn, IsString, Length, Matches, MaxLength, ValidateIf } from 'class-validator'
import type { Request, Response } from 'express'
import type { Route, Trip } from '../contracts'
import { Accounts } from './accounts'
import { Storage, router } from './storage'

class Email {
  @ApiProperty({ example: 'student@example.test' }) @IsEmail() @MaxLength(254) email!: string
}
class Credentials extends Email {
  @ApiProperty({ minLength: 10, maxLength: 128, format: 'password' })
  @IsString()
  @Length(10, 128)
  password!: string
}
class Signup extends Credentials {
  @ApiProperty() @IsString() @Length(1, 24) @Matches(/^[^<>\p{Cc}]+$/u) name!: string
  @ApiPropertyOptional() @ValidateIf((_, v) => v !== undefined) @Matches(/^\d{6}$/) code?: string
}
class Mail extends Email {
  @ApiProperty({ enum: ['register', 'reset'] }) @IsIn(['register', 'reset']) purpose!: 'register' | 'reset'
}
class Reset extends Credentials {
  @ApiProperty() @Matches(/^\d{6}$/) code!: string
}
class Erase {
  @ApiProperty({ format: 'password' }) @IsString() @Length(10, 128) password!: string
  @ApiProperty() @Equals(true) confirm!: boolean
}
const place = /^p(?:[0-2][0-9]|3[0-3])$/
class PathQuery {
  @ApiProperty({ example: 'p29' }) @Matches(place) from!: string
  @ApiProperty({ example: 'p22' }) @Matches(place) to!: string
}
class Favorite implements Trip {
  @ApiProperty({ example: 'p29' }) @Matches(place) origin!: string
  @ApiProperty({ example: 'p22' }) @Matches(place) destination!: string
}

const client = (req: Request) => req.socket.remoteAddress || 'unknown'
const same = () => new BadRequestException('起点和终点不能相同')

@Controller('api')
@ApiTags('校园')
export class Campus {
  constructor(
    private store: Storage,
    private accounts: Accounts,
  ) {}

  @Get('health')
  @ApiOperation({ summary: '检查数据库、缓存和路网' })
  async health() {
    try {
      const [, pong, route] = await Promise.all([
        this.store.db.query('SELECT 1'),
        this.store.cache.ping(),
        fetch(router + '/health', { signal: AbortSignal.timeout(2500) }),
      ])
      if (!route.ok || pong !== 'PONG') throw Error()
      return { ok: true, network: await route.json() }
    } catch {
      throw new ServiceUnavailableException('依赖服务未就绪')
    }
  }

  @Get('route')
  @ApiOperation({ summary: '查询模型步行路线，距离以米计' })
  async route(@Query() q: PathQuery): Promise<Route> {
    if (q.from === q.to) throw same()
    const ver = 'route:' + q.from + ':' + q.to
    const cached = await this.store.cache.get(ver)
    if (cached) return JSON.parse(cached)
    let route: Route
    try {
      const result = await fetch(router + '/route?from=' + q.from + '&to=' + q.to, {
        signal: AbortSignal.timeout(2500),
      })
      if (!result.ok) throw Error()
      route = (await result.json()) as Route
    } catch {
      throw new ServiceUnavailableException('路网暂时不可用')
    }
    await this.store.cache.set(ver, JSON.stringify(route), { EX: 300 })
    return route
  }

  @Get('me')
  @ApiOperation({ summary: '当前会话、收藏和邮件功能状态' })
  async me(@Req() req: Request) {
    const verification = this.accounts.mailEnabled
    try {
      const user = await this.accounts.session(req.headers.cookie)
      return { verification, user: await this.accounts.profile(user) }
    } catch (e) {
      if ((e as { status: number }).status !== 401) throw e
      return { verification, user: null }
    }
  }

  @Post('code')
  @ApiOperation({ summary: '发送注册或重置验证码' })
  async send(@Req() req: Request, @Body() dto: Mail) {
    const email = dto.email.toLowerCase()
    await this.accounts.limit(client(req), email, true)
    await this.accounts.send(email, dto.purpose)
    return { ok: true }
  }

  @Post('register')
  @ApiOperation({ summary: '注册并建立 HttpOnly 会话' })
  async register(@Req() req: Request, @Res({ passthrough: true }) res: Response, @Body() dto: Signup) {
    const email = dto.email.toLowerCase()
    await this.accounts.limit(client(req), email)
    return this.accounts.register(email, dto.password, dto.name, dto.code, res)
  }

  @Post('login')
  @ApiOperation({ summary: '登录，两小时有效' })
  async login(@Req() req: Request, @Res({ passthrough: true }) res: Response, @Body() dto: Credentials) {
    const email = dto.email.toLowerCase()
    await this.accounts.limit(client(req), email)
    return this.accounts.login(email, dto.password, res)
  }

  @Post('reset')
  @ApiOperation({ summary: '使用邮箱验证码重置密码并撤销全部登录' })
  async reset(@Req() req: Request, @Body() dto: Reset) {
    const email = dto.email.toLowerCase()
    await this.accounts.limit(client(req), email)
    await this.accounts.reset(email, dto.code, dto.password)
    return { ok: true }
  }

  @ApiCookieAuth()
  @Post('logout')
  @ApiOperation({ summary: '撤销当前会话' })
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.accounts.logout(await this.accounts.session(req.headers.cookie), res)
    return { ok: true }
  }

  @ApiCookieAuth()
  @Post('erase')
  @ApiOperation({ summary: '确认密码后删除账号与全部收藏' })
  async erase(@Req() req: Request, @Res({ passthrough: true }) res: Response, @Body() dto: Erase) {
    const session = await this.accounts.session(req.headers.cookie)
    await this.accounts.limit(client(req), session.email)
    await this.accounts.erase(session, dto.password, res)
    return { ok: true }
  }

  @ApiCookieAuth()
  @Post('save')
  @ApiOperation({ summary: '收藏一条路线，重复提交只保留一条' })
  async save(@Req() req: Request, @Body() dto: Favorite) {
    const session = await this.accounts.session(req.headers.cookie)
    if (dto.origin === dto.destination) throw same()
    await this.store.db.execute(
      'INSERT INTO favorites(owner,origin,destination) VALUES(?,?,?) ON DUPLICATE KEY UPDATE created_at=CURRENT_TIMESTAMP(6)',
      [session.id, dto.origin, dto.destination],
    )
    return this.accounts.profile(session)
  }

  @ApiCookieAuth()
  @Post('remove')
  @ApiOperation({ summary: '移除自己的路线收藏' })
  async remove(@Req() req: Request, @Body() dto: Favorite) {
    const session = await this.accounts.session(req.headers.cookie)
    await this.store.db.execute('DELETE FROM favorites WHERE owner=? AND origin=? AND destination=?', [
      session.id,
      dto.origin,
      dto.destination,
    ])
    return this.accounts.profile(session)
  }
}
