import test from 'node:test'
import assert from 'node:assert/strict'
import { arch, balancedGate, boatLength, creekAt, currentAt, flowStrength, fallTime, waveTime, gateMin, groundY, launch, newFlow, outlet, releasePose, step, xiaoman } from './flow'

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

test('partial lifts and retries leave the boat in her palms until the surge arrives', () => {
  const f = newFlow()
  f.time = creekAt
  for (let i = 0; i < 300; i++) step(f, i < 87, dt)
  assert.equal(f.gate, 0)
  assert.equal(f.latched, false)
  for (let i = 0; i < 180 && !f.latched; i++) step(f, true, dt)
  assert.ok(f.latched && !f.released)
  for (let i = 0; i < 120 && !f.released; i++) step(f, false, dt)
  assert.ok(f.releaseTime - f.latchTime >= waveTime)
  assert.ok(f.releaseTime - f.latchTime < waveTime + dt)
  while (f.time + dt - f.releaseTime < fallTime) step(f, false, dt)
  assert.deepEqual([f.boat.x, f.boat.z, f.boat.vx, f.boat.vz], [launch.x, launch.z, 0, 0])
  for (let i = 0; i < 25; i++) step(f, false, dt)
  assertDirection(f, -1, -1)
})

test('the paper matches the painted width and clears both stone lips before splashdown', () => {
  const f = newFlow()
  assert.equal(releasePose(f), null)
  f.released = true
  // Project the tips into the opening shot from the lens at (-.48, 1.04, 3.85).
  const painted = xiaoman.crouched * 196 / 962
  let lastY = Infinity
  for (let frame = 0; frame <= 48; frame++) {
    f.time = frame * fallTime / 48
    const pose = releasePose(f)
    assert.ok(pose && pose.y <= lastY)
    lastY = pose.y
    const width = boatLength * (Math.cos(pose.yaw) - (pose.x + .48) / (3.85 - pose.z) * Math.sin(pose.yaw))
    assert.ok(Math.abs(width - painted) < .017)
    if (pose.y <= groundY + .06) {
      assert.ok(pose.x + width / 2 < .15)
      assert.ok(pose.x - width / 2 > -.20)
    }
  }
  const landed = releasePose(f)
  assert.ok(landed && Math.abs(landed.x - launch.x) < 1e-6 && landed.y < .01)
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
  assert.equal(f.latched, true)
  for (let i = 0; i < 900; i++) {
    step(f, i > 300, dt)
    assert.equal(f.gate, balancedGate)
  }
  assert.ok(f.passed)
})

test('the river keeps carrying the hull past the bridge toward the lighted bend', () => {
  const f = newFlow()
  assert.equal(boatLength, .28)
  assert.equal(xiaoman.crouched, .82)
  assert.ok(4.4 / xiaoman.standing >= 3.2)
  f.time = creekAt
  for(let i = 0; i < 1200; i++) step(f, true, dt)
  assert.ok(f.passed)
  assert.ok(f.boat.z < arch.exitZ - 3 && f.boat.vz < 0)
})
