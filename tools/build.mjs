// Release inputs live in the public checkout. No paths to a developer's workspace.
import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const digest = data => createHash('sha256').update(data).digest('hex')
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n')

const versions = new Map()
function emit(file, data) {
  versions.set(file, file + '?v=' + digest(data).slice(0, 12))
  writeFileSync(file, data)
  console.log(file, data.length, digest(data))
}

const chunks = {
  'hotfix301-campus-full.mesh': ['campus.bin', 'campus-01.bin', 'campus-02.bin', 'campus-03.bin'],
  'hotfix301-campus-lite.mesh': [0,1,2].map(i => `eco180-campus-${i}.mesh`),
  'hotfix301-ground.mesh': [0,1,2].map(i => `ground-${i}.mesh`)
}
for (const [file, parts] of Object.entries(chunks)) {
  emit(file, Buffer.concat(parts.map(part => readFileSync("assets/model-parts/" + part))))
}

// Both the preload URL and runtime size/hash must agree with the shipped bytes.
const model = read('model.js')
const pages = [read('explore.html'), read('map.html')]
const specs = JSON.parse(read('map303-spec.json'))
for (const [file, length, sha] of [...specs, ...Array.from(
  model.matchAll(/\["([^"]+\.mesh)",\s*(\d+),\s*"([a-f0-9]{64})"\]/g),
  ([,file,size,sha]) => [file, Number(size), sha]
)]) {
  const data = readFileSync(file)
  if (length !== data.length || sha !== digest(data)) throw Error('Stale mesh metadata: ' + file)
  for (const html of pages) {
    if (html.includes("'" + file + "'") && !html.includes("'" + file + "','" + sha + "'")) {
      throw Error('Stale model preload: ' + file)
    }
  }
}

for (const [entry, outfile] of [
  ['hotfix303-walk-entry.js', 'hotfix303-drive.js'],
  ['map303-boot.js', 'hotfix303-map.js']
]) {
  const result = await build({
    entryPoints: [entry], bundle: true, format: 'esm', target: 'es2022',
    minify: true, write: false, outfile
  })
  emit(outfile, result.outputFiles[0].contents)
}

function stamp(page, file) {
  const html = read(page)
  const pattern = new RegExp(file.replaceAll('.', '\\.') + '\\?v=[a-z0-9]+', 'g')
  if (!pattern.test(html)) throw Error('Missing versioned link in ' + page + ': ' + file)
  writeFileSync(page, html.replace(pattern, versions.get(file)))
}
stamp('explore.html', 'hotfix303-drive.js')
stamp('map.html', 'hotfix303-map.js')
