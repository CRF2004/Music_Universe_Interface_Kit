import { it } from 'node:test';
import assert from 'node:assert/strict';
import { initialHands, startHands, stepHands, type HandKind } from './afternoonHands';

it('each shared hand action needs actual input followed by a separate confirmation', () => {
  for (const kind of ['untangle','ribbon','fly','pack','bell','map'] satisfies HandKind[]) {
    let s = startHands(kind);
    for(let i=0;i<400;i++) s=stepHands(s,false,.05);
    assert.equal(s.progress,0);
    for(let i=0;i<400&&s.mode!=='confirm';i++)s=stepHands(s,true,.05);
    assert.equal(s.mode,'confirm'); assert.equal(s.progress,1);
    assert.equal(stepHands(s,true,.05),s,'holding cannot confirm a story outcome');
  }
});
it('wind lifts before payout, with paused and invalid frames unable to advance it', () => {
  let s=startHands('fly');for(let i=0;i<60;i++)s=stepHands(s,true,.05);
  assert.equal(s.progress,0);assert.ok(s.windWait<3.2);
  const paused={...s,mode:'paused' as const};assert.equal(stepHands(paused,true,2),paused);
  assert.equal(stepHands(s,true,NaN),s);assert.equal(stepHands(s,true,-1),s);
  assert.equal(stepHands(initialHands(),true,1).mode,'idle');
});
it('single-key latch is an accessible hold alternative and release preserves partial work', () => {
  const start={...startHands('bell'),latched:true};const moved=stepHands(start,false,.05);
  assert.ok(moved.progress>0);const stopped={...moved,latched:false};assert.equal(stepHands(stopped,false,.05),stopped);
});
it('playing M3 reconstructs pre-release wind from source time instead of frame accumulation', () => {
  let s=startHands('fly');s=stepHands(s,true,.05,89.2);assert.ok(Math.abs(s.windWait-1)<1e-6);assert.equal(s.progress,0);
  s=stepHands(s,true,.05,88.2);assert.equal(s.windWait,0);
  s=stepHands(s,true,.05,92);assert.equal(s.windWait,3.2);assert.equal(s.progress,0);
  assert.ok(stepHands(s,true,.05,92.1).progress>0);
});
