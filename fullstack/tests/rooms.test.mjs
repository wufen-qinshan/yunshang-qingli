import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nearby, position } from '../dist/api/rooms.js'

test('position validation and vehicle bounds', () => {
  const pose = ['yard', 1, 0, 2, 3, false]
  assert.ok(position(pose))
  assert.ok(position([...pose, 3, 0, 4, 5]))
  for (const bad of [
    [...pose, 3, 0, 4, 6],
    [...pose, 1, 0.4],
    [...pose, 3, 0],
    [...pose, 0, -1],
    ['room', 30, 0, 0, 0, false],
    ['yard', NaN, 0, 0, 0, false],
    ['yard', 0, 0, 0, 0, 1],
  ]) {
    assert.equal(position(bad), false)
  }
})
test('visibility requires a shared zone and a 45 metre radius', () => {
  const here = ['yard', 0, 0, 0, 0, false]
  assert.equal(nearby(here, ['yard', 45, 0, 0, 0, false]), true)
  assert.equal(nearby(here, ['yard', 45.01, 0, 0, 0, false]), false)
  assert.equal(nearby(here, ['p22:1:hall', 0, 0, 0, 0, false]), false)
  assert.equal(nearby(here, undefined), false)
})
