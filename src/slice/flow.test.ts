import test from 'node:test'
import assert from 'node:assert/strict'
import { arch, balancedGate, creekAt, currentAt, flowStrength, gateMax, gateMin, launch, newFlow, outlet, step } from './flow'

const dt = 1 / 60

function assertDirection(f: ReturnType<typeof newFlow>, xSign: number, zSign: number) {
  const { x, z, vx, vz, yaw } = f.boat
  const water = currentAt(x, z, flowStrength(f.gate))
  assert.equal(Math.sign(water.x), xSign)
  assert.equal(Math.sign(water.z), zSign)
  assert.equal(Math.sign(vx), xSign)
  assert.equal(Math.sign(vz), zSign)
  const bow = { x: Math.cos(yaw), z: -Math.sin(yaw) }
  assert.ok(bow.x * vx + bow.z * vz > .98 * Math.hypot(vx, vz))
  assert.ok(bow.x * water.x + bow.z * water.z > .98 * Math.hypot(water.x, water.z))
}

test('the outlet follows the gate axis and turns into the downstream current', () => {
  const strength = flowStrength(balancedGate)
  const jet = currentAt(outlet.x, outlet.z, strength)
  assert.ok(jet.x > 0 && jet.z > 0)
  assert.ok(Math.abs(jet.x / jet.z - Math.tan(outlet.yaw)) < .001)
  const river = currentAt(arch.x, arch.z, strength)
  assert.ok(river.x < 0 && river.z < 0)
})

test('closed and low openings give the hull a weak downstream nudge beside Xiaoman', () => {
  for (const gate of [0, .12]) {
    const f = newFlow()
    for (let i = 0; i < 600; i++) step(f, true, dt)
    assert.equal(f.gate, 0)
    assert.deepEqual([f.boat.x, f.boat.z], [launch.x, launch.z])
    f.time = creekAt
    f.gate = gate
    for (let i = 0; i < 12; i++) step(f, f.gate < gate, dt)
    assertDirection(f, -1, -1)
    assert.ok(Math.hypot(f.boat.vx, f.boat.vz) < .09)
    for (let i = 0; i < 600; i++) step(f, f.gate < gate, dt)
    assert.ok(Math.hypot(f.boat.x - launch.x, f.boat.z - launch.z) < .06)
    assert.equal(f.released, false)
    assert.equal(f.passed, false)
  }
})

test('an overflowing jet carries the hull to the right and Xiaoman can draw it back for a retry', () => {
  const f = newFlow()
  f.time = creekAt
  f.gate = .95
  for (let i = 0; i < 25; i++) step(f, f.gate < .95, dt)
  assertDirection(f, 1, -1)
  assert.ok(f.boat.x > launch.x + .3)
  for (let i = 0; i < 180; i++) step(f, true, dt)
  assert.ok(f.boat.x > launch.x + .5 && f.boat.x < 1.08)
  assert.equal(f.steady, 0)
  assert.equal(f.passed, false)
  for (let i = 0; i < 480; i++) {
    const before = f.boat.x
    step(f, false, dt)
    assert.ok(Math.abs(f.boat.x - before) < .03)
  }
  assert.equal(f.swept, false)
  assert.ok(Math.hypot(f.boat.x - launch.x, f.boat.z - launch.z) < .02)
  let events = 0
  for (let i = 0; i < 1800; i++) if (step(f, true, dt)) events++
  assert.equal(events, 1)
})

test('a gate just above the upper mark already pushes the hull right', () => {
  const f = newFlow()
  f.time = creekAt
  f.gate = gateMax + .01
  for (let i = 0; i < 25; i++) step(f, f.gate < gateMax + .01, dt)
  assertDirection(f, 1, -1)
  assert.ok(f.boat.x > launch.x)
})

test('closed water holds its phase and release animation starts once per play', () => {
  const f = newFlow()
  f.time = creekAt
  step(f, false, dt)
  assert.equal(f.travel, 0)
  assert.equal(f.releaseTime, 0)
  for (let i = 0; i < 1200 && !f.released; i++) step(f, f.gate < balancedGate, dt)
  assert.ok(f.travel > 0)
  assert.equal(f.releaseTime, f.time)
  const start = f.releaseTime
  step(f, false, dt)
  assert.equal(f.releaseTime, start)
  assert.equal(newFlow().releaseTime, 0)
})

test('balanced flow carries the bow and hull through the middle arch and cues once per lap', () => {
  for (const fps of [30,60,120]) {
    const f = newFlow()
    let events = 0
    let centered = false
    for (let i = 0; i < 65 * fps; i++) {
      const previousZ = f.boat.z
      if (step(f, !f.released, 1 / fps)) {
        events++
        assert.ok(previousZ > arch.exitZ && f.boat.z <= arch.exitZ)
        assert.ok(f.time > creekAt + 12 && f.time < creekAt + 14)
      }
      if (previousZ > arch.z && f.boat.z <= arch.z) {
        assertDirection(f, -1, -1)
        assert.ok(Math.abs(f.boat.x - arch.x) < .05)
        centered = true
      }
    }
    assert.ok(centered)
    assert.equal(events, 1)
    assert.equal(f.gate, balancedGate)
  }
})

test('the latch needs a continuous 600 ms in range, then ignores both release and hold', () => {
  const f = newFlow()
  f.time = creekAt
  for (let i = 0; i < 100; i++) step(f, true, dt)
  assert.ok(f.steady > 0 && !f.released)
  for (let i = 0; i < 20; i++) step(f, false, dt)
  assert.equal(f.steady, 0)
  while (f.gate < gateMin) step(f, true, dt)
  for (let i = 0; i < 20; i++) step(f, true, dt)
  step(f, false, dt)
  assert.equal(f.steady, 0)
  step(f, true, dt)
  for (let i = 0; i < 34; i++) step(f, true, dt)
  assert.equal(f.released, false)
  step(f, true, dt)
  assert.equal(f.released, true)
  for (let i = 0; i < 900; i++) {
    step(f, i > 300, dt)
    assert.equal(f.gate, balancedGate)
  }
  assert.ok(f.passed)
})
