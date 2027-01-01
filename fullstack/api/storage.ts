import { Injectable, OnModuleDestroy, OnModuleInit, HttpException } from '@nestjs/common'
import { createPool } from 'mysql2/promise'
import { createClient } from 'redis'

export const origin = process.env.CAMPUS_ORIGIN || 'http://127.0.0.1:8820'
export const demo = process.env.CAMPUS_DEMO === '1'
export const router = process.env.ROUTING_URL || 'http://routing:8080'

@Injectable()
export class Storage implements OnModuleInit, OnModuleDestroy {
  readonly db = createPool({
    host: process.env.MYSQL_HOST || 'mysql',
    database: 'campus',
    user: 'campus',
    password: process.env.MYSQL_PASSWORD,
    connectionLimit: 10,
    queueLimit: 50,
    charset: 'utf8mb4',
    connectTimeout: 5000,
  })
  readonly cache = createClient({
    url: process.env.REDIS_URL || 'redis://redis:6379',
    disableOfflineQueue: true,
  }).on('error', () => console.error('Redis unavailable'))

  async onModuleInit() {
    if (!process.env.MYSQL_PASSWORD) throw new Error('Provide MYSQL_PASSWORD')
    await this.cache.connect()
    await this.db.query(`CREATE TABLE IF NOT EXISTS accounts (
      id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT, email VARCHAR(254) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin UNIQUE NOT NULL,
      name VARCHAR(24) NOT NULL, salt CHAR(32) NOT NULL, password_hash CHAR(64) NOT NULL,
      revision INT UNSIGNED NOT NULL DEFAULT 1, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB`)
    await this.db.query(`CREATE TABLE IF NOT EXISTS favorites (
      owner INT UNSIGNED NOT NULL, origin CHAR(3) NOT NULL, destination CHAR(3) NOT NULL,
      created_at TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP(6),
      PRIMARY KEY(owner,origin,destination),
      FOREIGN KEY(owner) REFERENCES accounts(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`)
  }

  // Set the counter's deadline atomically so a crash cannot leave a permanent ban.
  async limit(key: string, max: number, seconds = 300) {
    const attempts = await this.cache.eval(
      "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end; return n",
      { keys: ['limit:' + key], arguments: [String(seconds)] },
    )
    if (Number(attempts) > max) throw new HttpException('操作过于频繁，请稍后重试', 429)
  }

  async onModuleDestroy() {
    if (this.cache.isOpen) this.cache.destroy()
    await this.db.end()
  }
}
