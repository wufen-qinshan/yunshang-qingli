import 'reflect-metadata'
import { Module, ValidationPipe } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger'
import type { Request, Response, NextFunction } from 'express'
import { resolve } from 'node:path'
import { origin, Storage } from './storage'
import { Accounts } from './accounts'
import { Rooms } from './rooms'
import { Campus } from './controller'

@Module({ controllers: [Campus], providers: [Storage, Accounts, Rooms] })
class Application {}

async function start() {
  const app = await NestFactory.create<NestExpressApplication>(Application, { bodyParser: false })
  app.disable('x-powered-by')
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
      'X-Frame-Options': 'SAMEORIGIN',
    })
    if (req.headers.host !== new URL(origin).host) return res.sendStatus(403)
    if (req.path.startsWith('/api/')) res.set('Cache-Control', 'no-store')
    if (req.method === 'POST' && (req.headers.origin !== origin || !req.is('application/json'))) {
      return res.status(403).json({ message: '请使用本站页面操作' })
    }
    next()
  })
  app.useBodyParser('json', { limit: '8kb' })
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
  const swagger = new DocumentBuilder()
    .setTitle('云上青理 · 校园服务')
    .setDescription('在本站登录后使用账号接口。联机协议见仓库 fullstack/README.md。')
    .setVersion('1.0')
    .addCookieAuth('campus_session')
    .build()
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, swagger))
  app.useStaticAssets(resolve(__dirname, '../public'))
  app.get(Rooms).bind(app.getHttpServer())
  app.enableShutdownHooks()
  await app.listen(8820, '0.0.0.0')
}
void start()
