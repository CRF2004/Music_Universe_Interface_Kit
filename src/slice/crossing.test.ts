import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, beat, landing, newCrossing, phrase, silence, stones } from './crossing'

test('one step per piano attack, including early or late taps', () => {
  const c = newCrossing()
  assert.equal(c.target + phrase.start, 41.86)
  for (const offset of [-.42, .42, 0]) {
    const now = c.target + offset
    assert.equal(advance(c, now, true), 'hit')
    assert.equal(advance(c, now + .01, true), undefined)
    assert.equal(c.step, beat(c).lead - 1)
  }
  assert.equal(c.step, 3)
})

test('early tap and timeout both offer the same stone on the next phrase', () => {
  const c = newCrossing()
  for (let i = 0; i < 8; i++) {
    const early = i % 2 === 0
    assert.equal(advance(c, c.target + (early ? -.6 : .46), early), 'miss')
    assert.equal(beat(c).caption, '笨死了，抓紧呀！')
    assert.equal(beat(c).ring, 0)
    assert.equal(c.step, 0)
    advance(c, c.target - .33)
    assert.ok(beat(c).ready && beat(c).ring > 0)
  }
  assert.equal(c.target, 41.86 - phrase.start + phrase.end - phrase.start)
  assert.equal(advance(c, c.target, true), 'hit')
})

test('Xiaoman waits on the last stone through landing and the silent beat', () => {
  const c = newCrossing()
  for (let i = 1; i < stones.length; i++) {
    advance(c, c.target, true)
    assert.equal(c.step, i)
    assert.ok(stones[beat(c).lead])
  }
  assert.equal(c.finish, c.hit + landing)
  assert.equal(beat(c).lead, stones.length - 1)
  assert.equal(beat(c).ring, 0)
  advance(c, c.finish + silence - .01)
  assert.equal(beat(c).caption, '')
  advance(c, c.finish + silence + .01, true)
  assert.equal(beat(c).caption, '……其实我刚才故意走慢了一点。')
  assert.equal(c.step, 7)
  assert.equal(newCrossing().step, 0)
})
