import assert from 'node:assert/strict'
import { test } from 'node:test'
import { beckonTime, boatAt, driftTime, hangTime, initialAct, input, jumpPose, jumpTime, launchTime, nextCut, phaseAt, step, stone, updateGate, type Take } from './timeline'
import { cutoff, renderScore, sampleRate } from './score'
import { cameraAt } from './camera'
import { gateHeight } from './timeline'

test('camera always covers the frame and respects reduced motion', () => {
  for (const shot of ['title', {act: 1, start: 0, press: 1, latch: 2.1}, {act: 2, start: 0, jump: 7, scoop: 8},
    {act: 3, start: 0, hang: 1, ring: 2.1}, 'end'] as const) {
    for (let now = 0; now < 40; now += .05) {
      const {zoom, x, y} = cameraAt(shot, now, false)
      assert.ok(zoom >= 1 && zoom <= 1.08)
      assert.ok(x >= 0 && x <= 960 && y >= 0 && y <= 540)
      assert.equal(cameraAt(shot, now, true).zoom, 1)
    }
  }
})

test('the filter follows a released gate back to its closed position', () => {
  const take: Take = {act: 1, start: 0}
  input(take, 0)
  updateGate(take, .55, true)
  assert.equal(gateHeight(take, .55), .5)
  assert.ok(cutoff(gateHeight(take, .8)) > 420)
  assert.equal(cutoff(gateHeight(take, 1.1)), 420)
  input(take, 2)
  updateGate(take, 3.1)
  assert.equal(cutoff(gateHeight(take, 4)), 18000)
})

test('debug entry selects a fresh act, unknown values return to the gate', () => {
  assert.deepEqual(['1','2','3','4',''].map(act => initialAct('?act=' + act)), [1,2,3,1,1])
  assert.deepEqual(boatAt(0), { x: 303, y: 380 })
  assert.ok(Math.abs(boatAt(50).x - 573) < 2)
})

test('five shots follow the audio clock at three reading speeds', () => {
  for (const wait of [0, 6, 60]) {
    const gate: Take = { act: 1, start: .5 }
    input(gate, .5)
    assert.equal(updateGate(gate, 1, true), false)
    assert.equal(gate.press, undefined)
    input(gate, 1 + wait)
    assert.ok(updateGate(gate, 2.11 + wait))
    assert.equal(updateGate(gate, 5 + wait), false)
    assert.equal(phaseAt(gate, gate.latch! + beckonTime - .01), 'stream')
    assert.equal(phaseAt(gate, gate.latch! + beckonTime), 'chase')
    assert.equal(beckonTime - launchTime, 4.8)
    assert.equal(nextCut(gate)!.at, gate.latch! + beckonTime + 1.6)
    const creek: Take = { act: 2, start: nextCut(gate)!.at + .6 }
    const jump = creek.start + driftTime + wait
    assert.equal(input(creek, creek.start + driftTime - .01), undefined)
    assert.equal(input(creek, jump), 'jump')
    assert.equal(input(creek, jump + jumpTime + wait), 'scoop')
    assert.equal(phaseAt(creek, creek.scoop! + .539), 'pickup')
    assert.equal(phaseAt(creek, creek.scoop! + .54), 'scoop')
    const porch: Take = { act: 3, start: nextCut(creek)!.at + .6 }
    assert.equal(input(porch, porch.start + wait), 'hang')
    assert.ok(hangTime >= .95 && hangTime <= 1.1)
    assert.equal(phaseAt(porch, porch.hang! + hangTime - .01), 'unfold')
    assert.equal(phaseAt(porch, porch.hang! + hangTime), 'chime')
    assert.equal(input(porch, porch.hang! + hangTime + wait), 'ring')
    assert.equal(phaseAt(porch, porch.ring! + 2), 'wave')
    assert.equal(nextCut(porch)?.to, 'end')
    console.log('Seconds to desk', nextCut(porch)!.at + .7)
  }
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
  for (const [jump, scoop] of [[driftTime, driftTime + jumpTime], [17.8, 20], [24, 25]]) {
    const levels: number[] = []
    const window = sampleRate / 10
    for (let start = 0; start < (scoop + 4) * sampleRate; start += window) {
      let sum = 0
      for (let i = start; i < start + window; i++) {
        const v = score.bed[i % score.bed.length] + score.stream[i % score.stream.length]
          + (score.jump[i - jump * sampleRate] ?? 0)
          + (score.scoop[i - scoop * sampleRate] ?? 0) + (score.ticks[i - driftTime * sampleRate] ?? 0)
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
