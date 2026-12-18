import test from 'node:test'
import assert from 'node:assert/strict'
import { newFlow, step, creekAt, releaseAt } from './flow'
test('water stays locked at the map, low eddies and high flow cannot finish', () => {
  const f = newFlow()
  for (let i = 0; i < 600; i++) step(f, true, 1 / 60)
  assert.equal(f.gate, 0)
  for (let i = 0; i < 1200; i++) step(f, false, 1 / 60)
  assert.ok(f.drift < -.99)
  for (let i = 0; i < 1200; i++) step(f, true, 1 / 60)
  assert.ok(f.drift > .99)
  assert.equal(f.steady, 0)
  assert.equal(f.passed, false)
})
test('balancing releases the boat irreversibly and emits one crossing per play', () => {
  for (const fps of [30, 60, 120]) {
    const f = newFlow()
    let events = 0
    for (let i = 0; i < 65 * fps; i++) {
      if (step(f, f.gate < .52 && f.steady < releaseAt, 1 / fps)) {
        events++
        assert.ok(f.time > creekAt + 23 && f.time < 38)
      }
    }
    assert.equal(events, 1)
  }
})
