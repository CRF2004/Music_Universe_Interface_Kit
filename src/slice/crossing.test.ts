import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, beat, chase, landing, newCrossing, phrases, quietHint, silence, stones } from './crossing'

test('one step per piano attack, including early or late taps', () => {
  const c = newCrossing()
  assert.equal(c.target, 2.435)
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
    assert.equal(beat(c).caption, ['慢一点也没关系。','听水声，跟我一起跳。'][i] ?? quietHint)
    assert.equal(c.step, 0)
    advance(c, c.target - .33)
    assert.ok(beat(c).ready)
  }
  assert.equal(c.target, c.miss + c.interval)
  assert.equal(advance(c, c.target, true), 'hit')
})

test('Xiaoman waits on the last stone through landing and the silent beat', () => {
  const c = newCrossing()
  for (let i = 1; i <= stones.length; i++) {
    advance(c, c.target, true)
    assert.equal(c.step, i)
    assert.ok(stones[beat(c).lead])
  }
  assert.equal(c.finish, c.hit + c.flight)
  assert.equal(beat(c).lead, stones.length - 1)
  advance(c, c.finish + silence - .01)
  assert.equal(beat(c).caption, '')
  advance(c, c.finish + silence + .01, true)
  assert.equal(beat(c).caption, '……到对岸，今天就要结束了呢。')
  assert.equal(c.step, 8)
  assert.equal(newCrossing().step, 0)
})

test('miss guidance cools down, keeps a quiet prompt across retries and resets on replay', () => {
  const c = newCrossing()
  advance(c,c.target+.46)
  assert.equal(beat(c).caption,'慢一点也没关系。')
  advance(c,c.target-.84,true)
  assert.equal(beat(c).caption,quietHint)
  advance(c,c.target+.46)
  assert.equal(beat(c).caption,'听水声，跟我一起跳。')
  for (let i=0;i<12;i++) {
    advance(c,c.target)
    assert.ok(beat(c).ready)
    assert.equal(beat(c).caption,'跳！')
    advance(c,c.target+.46)
    assert.ok(beat(c).catching)
    assert.equal(beat(c).caption,quietHint)
  }
  assert.equal(advance(c,c.target,true),'hit')
  assert.equal(c.step,1)
  advance(c,c.target+.46)
  assert.equal(beat(c).caption,'')
  assert.equal(newCrossing().hints,0)
})

test('the boat reaches the landing only on the eighth attack, and waits through misses',()=>{
  const c=newCrossing()
  const notes=[84,84,79,81,88,83,86,86]
  for(const note of notes){
    const prior=chase(c)
    advance(c,c.target+.45)
    assert.equal(chase(c).z,prior.z)
    advance(c,c.target,true)
    assert.equal(c.hz,440*2**((note-69)/12))
    assert.equal(chase(c).z,prior.z)
    advance(c,c.hit+c.flight)
    assert.ok(chase(c).z<prior.z)
    assert.equal(chase(c).wake,c.step<8?1:0)
  }
  assert.ok(Math.abs(chase(c).z+5.66)<1e-9)
  assert.ok(Math.abs(chase(c).x-1.374)<.002)
})

test('only landings advance the recording, even after a long wait mid-phrase', () => {
  const c = newCrossing()
  let offset = 40.836
  for (const [i, phrase] of phrases.entries()) {
    assert.equal(phrase.offset, offset)
    assert.ok(phrase.duration >= 1.5 && phrase.duration <= 3)
    if (i === 3) {
      assert.equal(advance(c, c.target + 14), 'miss')
      assert.equal(c.step, i)
    }
    const jump = c.target + .08
    assert.equal(advance(c, jump, true), 'hit')
    assert.ok(Math.abs(c.target + landing - (jump + c.flight + phrase.duration)) < 1e-10)
    assert.equal(beat(c).landed, -c.flight)
    advance(c, jump + c.flight)
    assert.ok(Math.abs(beat(c).landed) < 1e-10)
    offset += phrase.duration
  }
  assert.equal(offset, 59.729)
})

test('the arc absorbs all successful early and late taps without cutting or duplicating a note', () => {
  const c = newCrossing()
  let onset = c.target + landing
  for (const delta of [0, -.44, .44, .26, .4, -.36, .44, -.44]) {
    assert.equal(advance(c, c.target + delta, true), 'hit')
    assert.ok(Math.abs(c.hit + c.flight - onset) < 1e-10)
    onset += phrases[c.step - 1].duration
  }
})

test('Xiaoman prepares before the window and the closing line follows the last note by 650 ms', () => {
  const c = newCrossing()
  advance(c,c.target-.78)
  assert.ok(beat(c).prepare > .3 && !beat(c).ready)
  advance(c,c.target-.45)
  assert.ok(beat(c).prepare > .99 && !beat(c).ready)
  advance(c,c.target-.3)
  assert.ok(beat(c).prepare > .99 && beat(c).ready)
  advance(c,c.target)
  assert.equal(beat(c).prepare,0)
  assert.ok(Math.abs(silence - phrases[7].duration - .65)<1e-9)
})

test('an early jump smoothly releases the held crouch', () => {
  const c = newCrossing()
  assert.equal(advance(c,c.target-.4,true),'hit')
  assert.equal(beat(c).prepare,1)
  advance(c,c.hit+.07)
  assert.ok(Math.abs(beat(c).prepare-.5)<1e-9)
  advance(c,c.hit+.15)
  assert.equal(beat(c).prepare,0)
})
