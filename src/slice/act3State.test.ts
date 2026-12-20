import assert from 'node:assert/strict'
import { test } from 'node:test'
import { act3InputAction, act3MapMarks, advanceAct3, newAct3 } from './act3State'

test('third act follows the porch, hanging, ringing, desk and finale in order', () => {
  const start = newAct3()
  assert.equal(advanceAct3(start, { type: 'interact' }), start)
  const hang = advanceAct3(start, { type: 'porch-arrived' })
  assert.equal(hang.phase, 'hang-chime')
  const ring = advanceAct3(hang, { type: 'interact' })
  assert.equal(ring.phase, 'ring-chime')
  assert.equal(advanceAct3(ring, { type: 'farewell-complete' }), ring)
  const rung = advanceAct3(ring, { type: 'interact' })
  assert.equal(rung.rung, true)
  assert.equal(advanceAct3(rung, { type: 'interact' }), rung)
  const desk = advanceAct3(rung, { type: 'farewell-complete' })
  assert.equal(desk.phase, 'return-desk')
  assert.deepEqual(act3MapMarks(desk), ['crooked-star', 'paper-boat', 'wind-chime'])
  const end = advanceAct3(desk, { type: 'desk-returned' })
  assert.equal(end.phase, 'finale-card')
  assert.equal(advanceAct3(end, { type: 'interact' }), end)
  assert.deepEqual(advanceAct3(end, { type: 'replay-all' }), start)
  assert.deepEqual(advanceAct3(end, { type: 'replay-act' }), start)
  assert.deepEqual(act3MapMarks(start), ['crooked-star', 'paper-boat'])
})

test('only primary pointer and fresh activation keys trigger interaction', () => {
  const action = { type: 'interact' }
  assert.deepEqual(act3InputAction({ kind: 'pointer', button: 0 }), action)
  assert.deepEqual(act3InputAction({ kind: 'key', key: ' ', repeat: false }), action)
  assert.deepEqual(act3InputAction({ kind: 'key', key: 'Enter', repeat: false }), action)
  assert.equal(act3InputAction({ kind: 'pointer', button: 2 }), undefined)
  assert.equal(act3InputAction({ kind: 'key', key: ' ', repeat: true }), undefined)
  assert.equal(act3InputAction({ kind: 'key', key: 'Escape', repeat: false }), undefined)
})
