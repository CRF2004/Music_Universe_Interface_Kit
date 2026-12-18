import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { arch, newFlow } from './flow'
import { cue, scoreClock, sunlight } from './score'

test('the director cues belong to the supplied recording', () => {
  const source = readFileSync('assets/source/audio/one-summers-day.mp3')
  assert.equal(createHash('sha256').update(source).digest('hex'),
    '6d3eae25db66801b2499021503bd863c9a365c12b07c546f2378e7676a59dc89')
})

test('a hesitant or quick release reaches the same downbeat, even across missed frames', () => {
  for (const [fps, wait, target] of [[30, 0, .37], [60, 19, .71], [120, 240, .54]]) {
    const f = newFlow()
    const advance = scoreClock(f)
    advance(wait, false)
    assert.equal(f.scoreTime, Math.min(wait, cue.creekOnly))
    let pickup = 0
    for (let i = 1; i < 55 * fps && !f.passed; i++) {
      const elapsed = wait + i / fps
      const last = f.scoreTime
      advance(elapsed, f.gate < target)
      if (f.released && !pickup) pickup = f.scoreTime
      if (f.passed) {
        assert.ok(f.boat.z <= arch.exitZ)
        assert.ok(last < cue.crossing && f.scoreTime >= cue.crossing - 1e-8)
        assert.ok(f.scoreTime - cue.crossing <= 1 / fps + 1e-8)
        advance(elapsed + 12, false)
        assert.ok(f.scoreTime > cue.question && f.scoreTime < cue.silence)
      }
    }
    assert.ok(f.passed && pickup > 158 && pickup < 158.5)
  }
})

test('light recedes before the question and replay starts in the room', () => {
  assert.equal(sunlight(cue.crossing), 0)
  assert.equal(sunlight(cue.sunlight), 1)
  assert.equal(sunlight(cue.question), 0)
  const f = newFlow()
  scoreClock(f)(1, false)
  assert.equal(f.scoreTime, 1)
  assert.equal(f.passed, false)
})
