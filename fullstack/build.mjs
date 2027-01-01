import { build } from 'esbuild'
import { landing } from './web/landing.mjs'
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const out = 'dist/public/'
const files = JSON.parse(readFileSync('../server/web-files.json', 'utf8'))
for (const file of [
  ...files,
  'homepage.js',
  'homepage.css',
  'together300.js',
  'hotfix303-drive.js',
  'hotfix303-map.js',
]) {
  if (file === 'index.html') continue
  if (!/^[a-zA-Z0-9_/.-]+$/.test(file) || file.includes('..') || file.startsWith('server/')) throw Error(file)
  mkdirSync(dirname(out + file), { recursive: true })
  copyFileSync('../' + file, out + file)
}
writeFileSync(out + 'index.html', landing(readFileSync('../visit.html', 'utf8')))
copyFileSync('web/index.html', out + 'campus.html')
copyFileSync('web/landing.css', out + 'landing.css')
copyFileSync('web/landing.js', out + 'landing.js')
copyFileSync('web/drive.jpg', out + 'drive.jpg')
writeFileSync(
  out + 'game.html',
  '<!doctype html><meta charset="utf-8"><title>校园游戏</title><meta http-equiv="refresh" content="0;url=/campus.html?play=lobby"><a href="/campus.html?play=lobby">游戏大厅</a>',
)
const embedded = `<script>if (self !== top) document.documentElement.classList.add('in-campus')</script>
<style>${readFileSync('web/embedded.css', 'utf8')}</style></head>`
const map = readFileSync('../map.html', 'utf8').replace('</head>', embedded)
writeFileSync(out + 'map.html', map)
const scene = readFileSync('../explore.html', 'utf8')
  .replace('</head>', embedded)
  .replaceAll(/hotfix303-drive\.js\?v=[a-z0-9]+/g, 'scene.js')
  .replace('<script async src="together300.js?v=external"></script>', '')
if (!scene.includes('src="scene.js"') || scene.includes('together300.js')) throw Error('Check scene entry')
writeFileSync(out + 'scene.html', scene)
const options = { bundle: true, format: 'esm', target: 'es2022', minify: true, charset: 'utf8' }
await build({
  ...options,
  entryPoints: ['web/main.tsx'],
  external: ['/scenes/*', '/drive.jpg', '/photo301-dusk.jpg'],
  jsx: 'automatic',
  outfile: out + 'workspace.js',
})
await build({
  ...options,
  entryPoints: ['../hotfix303-walk-entry.js'],
  outfile: out + 'scene.js',
  plugins: [
    {
      name: 'room-bridge',
      setup(builder) {
        builder.onResolve({ filter: /^\.\/(live|hike)\.js$/ }, () => ({ path: resolve('web/bridge.ts') }))
      },
    },
  ],
})
