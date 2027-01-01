// The scene and routing service must agree on every entrance and edge.
import { edges, entrances, plan } from '../walk.js'
import { readFileSync } from 'node:fs'

const places = JSON.parse(readFileSync(new URL('../places.json', import.meta.url)))
const entry = Object.fromEntries(places.map(({ id }) => [id, entrances[Number(id.slice(1))]]))
const graph = { entry, edges: [...edges.values()] }
if (process.argv.includes('--reference')) {
  graph.reference = []
  for (const { id: a } of places)
    for (const { id: b } of places) {
      if (a !== b) {
        const { meters, minutes } = plan(a, b)
        graph.reference.push([a, b, meters, minutes])
      }
    }
}
process.stdout.write(JSON.stringify(graph))
