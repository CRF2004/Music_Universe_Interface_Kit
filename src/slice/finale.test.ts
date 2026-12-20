import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dissolve, echo, finalePose, latch } from './finale'

test('the hook seats before a ring and seeking restores both map states',()=>{
  const initial=finalePose(1,-Infinity,-Infinity,false)
  assert.equal(initial.raise,0)
  assert.equal(initial.veil,0)
  assert.equal(initial.wave,0)
  assert.equal(finalePose(2,-latch/2,-Infinity,false).raise,.5)
  const frame=(t:number)=>finalePose(t+4,t+1,t,false)
  const two=frame(echo-1)
  assert.equal(two.desk,true)
  assert.equal(two.boat,1)
  assert.equal(two.chime,0)
  assert.equal(frame(echo+1).chime,1)
  assert.deepEqual(frame(echo-1),two)
  assert.equal(frame(dissolve).veil,1)
  assert.equal(frame(dissolve-.01).desk,false)
})

test('reduced effects retain the farewell and marks without the moving glass closeup',()=>{
  const frame=finalePose(9,8,6,true)
  assert.equal(frame.wave,1)
  assert.equal(frame.push,0)
  assert.equal(frame.shell,0)
  assert.equal(frame.tongue,0)
  assert.equal(finalePose(20,19,echo+1,true).chime,1)
})
