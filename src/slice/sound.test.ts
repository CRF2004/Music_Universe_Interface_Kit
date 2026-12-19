import test from 'node:test'
import assert from 'node:assert/strict'
import { newFlow } from './flow'
import { cue } from './score'
import { sluiceMix } from './sound'

test('wood follows real travel, seats once and ignores the release lock', () => {
  const f = newFlow()
  f.gate = .24
  const lift = sluiceMix(f, 0, 1)
  assert.equal(lift.friction, 1)
  assert.equal(sluiceMix(f, 0, 2).friction, .5)
  assert.equal(sluiceMix(f, f.gate, 1).friction, 0)
  f.gate = 0
  const drop = sluiceMix(f, .16, 1)
  assert.ok(drop.friction > 0 && drop.friction < lift.friction)
  assert.ok(drop.seated && !sluiceMix(f, 0, 1).seated)
  f.released = true
  f.gate = .54
  assert.equal(sluiceMix(f, .42, .016).friction, 0)
})

test('water builds from silence and leaves room for the bridge and the look', () => {
  const f = newFlow()
  const mix = () => sluiceMix(f, f.gate, 1)
  assert.equal(mix().rush + mix().spray, 0)
  let last = mix()
  for (let i = 1; i <= 100; i++) {
    f.gate = i / 100
    const next = mix()
    assert.ok(next.rush > last.rush && next.spray > last.spray)
    last = next
  }
  f.scoreTime = cue.crossing
  assert.ok(mix().rush < .2 && mix().spray < .2)
  f.scoreTime = cue.look
  assert.equal(mix().rush + mix().spray, 0)
})
