import assert from 'node:assert/strict'
import { test } from 'node:test'
import { boatAt, driftTime, endingTime, jumpPose, jumpTime, phaseAt, step, stone } from './timeline'
import { renderScore, sampleRate } from './score'

test('input gates follow music time through replay and long holds', () => {
  const take = { start: 0, jump: driftTime, scoop: driftTime + jumpTime }
  assert.equal(phaseAt({start: 0}, 5), 'drift')
  assert.equal(phaseAt({start: 0}, 50), 'wait')
  assert.equal(phaseAt({start: 0, jump: 7}, 7.8), 'jump')
  assert.equal(phaseAt({start: 0, jump: 7}, 7.85), 'land')
  assert.equal(phaseAt(take, take.scoop + .034), 'pickup')
  assert.equal(phaseAt(take, take.scoop + .539), 'pickup')
  assert.equal(phaseAt(take, take.scoop + .54), 'scoop')
  assert.equal(phaseAt(take, 10.63), 'scoop')
  assert.equal(phaseAt(take, take.scoop + endingTime), 'end')
  assert.equal(phaseAt({ ...take, replay: 11 }, 11.1), 'replay')
  assert.equal(phaseAt({ start: 15 }, 15), 'drift')
  assert.deepEqual(boatAt(0), { x: 303, y: 380 })
  assert.ok(Math.abs(boatAt(50).x - 573) < 2)
})

test('hard cuts share the planted baseline on launch and impact', () => {
  const times = [-1, 0, .139, .14, .33, .519, .52, .679, .68]
  assert.deepEqual(times.map(t => jumpPose(t).cel),
    ['reach','crouch','crouch','leap','leap','leap','crouch','crouch','reach'])
  assert.equal(jumpPose(.14).y, stone.y)
  assert.equal(jumpPose(.33).lift, 1)
  assert.equal(jumpPose(.52).y, step.y)
  assert.equal(jumpPose(.85).x, step.x)
})

test('mix stays inside a 6 dB range including instant cues and a late pickup', () => {
  const score = renderScore()
  for (const [jump, scoop] of [[5.25, 6.1], [7.8, 10], [12, 13]]) {
    const levels: number[] = []
    const window = sampleRate / 10
    for (let start = 0; start < (scoop + endingTime) * sampleRate; start += window) {
      let sum = 0
      for (let i = start; i < start + window; i++) {
        const v = score.bed[i % score.bed.length] + (score.jump[i - jump * sampleRate] ?? 0)
          + (score.scoop[i - scoop * sampleRate] ?? 0) + (score.ticks[i - 4.3 * sampleRate] ?? 0)
        sum += v * v
        assert.ok(Math.abs(v) < .95)
      }
      levels.push(10 * Math.log10(sum / window))
    }
    const span = Math.max(...levels) - Math.min(...levels)
    console.log('100ms RMS span (dB)', span)
    assert.ok(span <= 6)
  }
})
