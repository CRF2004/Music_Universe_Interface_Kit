import { it } from 'node:test';
import assert from 'node:assert/strict';
import { initialAfternoonStory } from '../project/afternoonStory';
import { afternoonSoundFrame } from './afternoonSoundEvents';
import { renderAfternoonSound,afternoonSoundDurations } from './afternoonSoundDesign';

it('bell rings only after explicit confirmed ribbon ownership transfer, never from seek, arrival or fixture jumps',()=>{
  const a=initialAfternoonStory();a.active=true;a.node='bell';a.facts.ribbonOwner='player';a.hands={kind:'bell',mode:'confirm',progress:1,latched:false,windWait:0};
  const b=structuredClone(a);b.node='promise';b.facts.ribbonOwner='bell';
  assert.deepEqual(afternoonSoundFrame(a,b).shots,['bell']);
  assert.deepEqual(afternoonSoundFrame(b,b).shots,[]);
  a.hands.mode='working';assert.deepEqual(afternoonSoundFrame(a,b).shots,[]);
  a.active=false;assert.deepEqual(afternoonSoundFrame(a,b).shots,[]);
});
it('paper follows real pickup, lift and final handoff without catching up skipped progress or rewinds',()=>{
  const a=initialAfternoonStory();a.active=true;a.node='departure';
  const b=structuredClone(a);b.node='departure';b.facts.mapOwner='player';
  assert.deepEqual(afternoonSoundFrame(a,b).shots,['paper']);
  a.node='promise-action';a.facts.promiseChoice='cityMap';a.hands={kind:'map',mode:'working',progress:.699,latched:false,windWait:0};
  const c=structuredClone(a);c.hands.progress=.71;
  assert.deepEqual(afternoonSoundFrame(a,c).shots,['paper']);
  assert.deepEqual(afternoonSoundFrame(c,c).shots,[]);
  assert.deepEqual(afternoonSoundFrame(c,a).shots,[]);
  c.hands.progress=1;assert.deepEqual(afternoonSoundFrame(a,c).shots,[]);
  c.hands.mode='confirm';const d=structuredClone(c);d.node='snack';d.facts.promise='cityMap';
  assert.deepEqual(afternoonSoundFrame(c,d).shots,['paper']);
  d.facts.promise='newTrail';assert.deepEqual(afternoonSoundFrame(c,d).shots,[]);
});
it('continuous foley requires actual progress and pauses immediately without replaying completion sounds',()=>{
  const a=initialAfternoonStory();a.active=true;a.node='boat-second';a.creek.mode='playing';
  const b=structuredClone(a);b.creek.flowTravel=.02;
  assert.equal(afternoonSoundFrame(a,b).water,1);
  assert.equal(afternoonSoundFrame(b,b).water,0);
  b.creek.mode='paused';assert.equal(afternoonSoundFrame(a,b).water,0);
  a.node='kite-action';a.hands={kind:'pack',mode:'working',progress:.49,windWait:0,latched:false};
  const c=structuredClone(a);c.hands.progress=.5;
  assert.equal(afternoonSoundFrame(a,c).rope,1);assert.deepEqual(afternoonSoundFrame(a,c).shots,['paper']);
  c.hands.mode='paused';assert.equal(afternoonSoundFrame(a,c).rope,0);
  c.hands.mode='working';c.hands.progress=.9;assert.equal(afternoonSoundFrame(a,c).rope,0);
});
it('original sound buffers are deterministic, bounded, finite and looping endpoints join',()=>{
  for(const kind of ['bell','paper','water','rope'] as const){
    const data=renderAfternoonSound(kind,24000);
    assert.equal(data.length,Math.round(24000*afternoonSoundDurations[kind]));
    assert.deepEqual(data,renderAfternoonSound(kind,24000));
    assert.ok(data.every(n=>Number.isFinite(n)&&Math.abs(n)<.2));
    assert.ok(data.some(n=>Math.abs(n)>.005));
    if(kind==='water'||kind==='rope')assert.equal(data[0],data.at(-1));
    else {assert.ok(Math.abs(data[0])===0);assert.ok(Math.abs(data.at(-1)??0)<.0001);}
  }
  assert.throws(()=>renderAfternoonSound('paper',0));
  assert.throws(()=>renderAfternoonSound('water',NaN));
});
